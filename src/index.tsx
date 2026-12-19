import { callable, definePlugin } from "@decky/api";
import {
  ButtonItem,
  DropdownItem,
  PanelSection,
  PanelSectionRow,
  Router,
  SliderField,
  ToggleField,
  staticClasses,
} from "@decky/ui";
import { useEffect, useRef, useState } from "react";

type Settings = {
  multiplier: number;
  flow_scale: number;
  performance_mode: boolean;
  fp16: boolean;
  base_fps: number;
  timing_log: boolean;
};
type State = {
  installed: boolean;
  layer_available: boolean;
  global: Settings;
  profile: { enabled: boolean; settings: Settings } | null;
  dll: string | null;
};
type Result = { ok: boolean; detail: string };
type Check = { label: string; ok: boolean; detail: string };

const getState = callable<[appid: number | null], State>("get_state");
const install = callable<[], Result>("install");
const uninstall = callable<[], Result>("uninstall");
const saveSettings = callable<[scope: string, appid: number | null, name: string, settings: Settings], Settings>(
  "save_settings"
);
const setProfileEnabled = callable<[appid: number, name: string, enabled: boolean], boolean>(
  "set_profile_enabled"
);
const diagnose = callable<[], Check[]>("diagnose");

const LAUNCH = "~/lsfg %command%";
// dropdown keys are strings: a numeric 0 can be treated as "nothing selected"
const MULTIPLIERS = [
  { data: "0", label: "Off" },
  ...["2", "3", "4"].map((m) => ({ data: m, label: `${m}×` })),
];
const BASE_FPS = [
  { data: "0", label: "Off" },
  { data: "15", label: "15" },
  { data: "20", label: "20" },
  { data: "25", label: "25" },
  { data: "30", label: "30" },
  { data: "40", label: "40" },
];

const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

const runningApp = (): { appid: number; name: string } | null => {
  const app = (Router as any).MainRunningApp;
  if (!app) return null;
  return { appid: Number(app.appid), name: String(app.display_name ?? app.appid) };
};

function Content() {
  const running = runningApp();
  const appid = running ? running.appid : null;
  const [state, setState] = useState<State | null>(null);
  const [msg, setMsg] = useState("");
  const [checks, setChecks] = useState<Check[]>([]);
  const timer = useRef<number>(0);

  const refresh = async () => setState(await getState(appid));
  useEffect(() => {
    refresh();
  }, []);

  if (!state) return <PanelSection title="LSFG-VK RP5">Loading…</PanelSection>;

  const perGame = !!(running && state.profile && state.profile.enabled);
  const s: Settings = perGame ? (state.profile as { settings: Settings }).settings : state.global;
  const on = s.multiplier > 0;
  const out = on && s.base_fps > 0 ? s.base_fps * s.multiplier : 0;
  const hint = out
    ? `${s.base_fps} x ${s.multiplier} = ${out} FPS output` +
      (out > 60 || 60 % out !== 0
        ? ". Does not divide evenly into 60 Hz: expect judder (try 30x2, 20x3 or 15x4)."
        : "")
    : "";

  const change = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch };
    setState(
      perGame
        ? { ...state, profile: { enabled: true, settings: next } }
        : { ...state, global: next }
    );
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      await saveSettings(perGame ? "game" : "global", appid, running ? running.name : "", next);
      setMsg("Saved. Applies on next game launch.");
    }, 400);
  };

  const togglePerGame = async (v: boolean) => {
    if (!running) return;
    await setProfileEnabled(running.appid, running.name, v);
    await refresh();
    setMsg(
      v
        ? `Per-game profile on for "${running.name}"`
        : `Per-game profile off: "${running.name}" uses the default settings`
    );
  };

  const setForRunning = () => {
    const api = (window as any).SteamClient?.Apps?.SetAppLaunchOptions;
    if (!running || !api) {
      setMsg("Start a game and open the plugin from its menu.");
      return;
    }
    api(running.appid, LAUNCH);
    setMsg(`Launch options set for "${running.name}": ${LAUNCH}`);
  };

  return (
    <>
      <PanelSection title="lsfg-vk">
        <PanelSectionRow>
          {state.installed ? "✓ Installed" : "✗ Not installed"}
          {state.layer_available ? "" : " (layer missing from plugin)"}
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={!state.layer_available}
            onClick={async () => {
              const r = await install();
              setMsg(r.detail);
              refresh();
            }}
          >
            {state.installed ? "Reinstall" : "Install lsfg-vk"}
          </ButtonItem>
        </PanelSectionRow>
        {state.installed && (
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              onClick={async () => {
                const r = await uninstall();
                setMsg(r.detail);
                refresh();
              }}
            >
              Uninstall lsfg-vk
            </ButtonItem>
          </PanelSectionRow>
        )}
        {!state.dll && (
          <PanelSectionRow>Lossless Scaling not found: install it from Steam</PanelSectionRow>
        )}
      </PanelSection>

      <PanelSection title="Game launch options">
        <PanelSectionRow>{LAUNCH}</PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            onClick={async () =>
              setMsg((await copyText(LAUNCH)) ? "Copied" : `Could not copy, enter manually: ${LAUNCH}`)
            }
          >
            Copy
          </ButtonItem>
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" disabled={!running} onClick={setForRunning}>
            {running ? `Set for "${running.name}"` : "Set for running game"}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={perGame && running ? `Settings: ${running.name}` : "Settings: default"}>
        <PanelSectionRow>
          <ToggleField
            label="Use per-game profile"
            description={
              running
                ? "On: changes are saved for this game only. Off: the game uses the default settings."
                : "Open the plugin from a running game to use per-game profiles."
            }
            checked={perGame}
            disabled={!running}
            onChange={togglePerGame}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label="Frame multiplier"
            rgOptions={MULTIPLIERS}
            selectedOption={String(s.multiplier)}
            onChange={(o) => change({ multiplier: Number(o.data) })}
          />
        </PanelSectionRow>
        {on && (
          <PanelSectionRow>
            <SliderField
              label="Flow scale (lower = faster)"
              value={s.flow_scale}
              min={0.25}
              max={1}
              step={0.05}
              showValue
              onChange={(v: number) => change({ flow_scale: v })}
            />
          </PanelSectionRow>
        )}
        {on && (
          <PanelSectionRow>
            <ToggleField
              label="Performance mode"
              checked={s.performance_mode}
              onChange={(v: boolean) => change({ performance_mode: v })}
            />
          </PanelSectionRow>
        )}
        {on && (
          <PanelSectionRow>
            <ToggleField
              label="FP16"
              description="Turn off if you see artifacts"
              checked={s.fp16}
              onChange={(v: boolean) => change({ fp16: v })}
            />
          </PanelSectionRow>
        )}
        <PanelSectionRow>
          <DropdownItem
            label="Base FPS limit"
            description="Caps the game's own FPS before frame generation, in any game. With frame generation Off only DXVK games (D3D9-11) are limited"
            rgOptions={BASE_FPS}
            selectedOption={String(s.base_fps)}
            onChange={(o) => change({ base_fps: Number(o.data) })}
          />
        </PanelSectionRow>
        {hint && <PanelSectionRow>{hint}</PanelSectionRow>}
        {on && (
          <PanelSectionRow>
            <ToggleField
              label="Timing log"
              description="Debug: writes frame timings to ~/lsfg-vk-timing.log"
              checked={s.timing_log}
              onChange={(v: boolean) => change({ timing_log: v })}
            />
          </PanelSectionRow>
        )}
      </PanelSection>

      {msg && (
        <PanelSection title="Status">
          <PanelSectionRow>{msg}</PanelSectionRow>
        </PanelSection>
      )}

      <PanelSection title="Diagnostics">
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={async () => setChecks(await diagnose())}>
            Run checks
          </ButtonItem>
        </PanelSectionRow>
        {checks.map((c) => (
          <PanelSectionRow key={c.label}>
            {c.ok ? "✓" : "✗"} {c.label}
            {c.detail ? `: ${c.detail}` : ""}
          </PanelSectionRow>
        ))}
      </PanelSection>
    </>
  );
}

export default definePlugin(() => ({
  name: "LSFG-VK RP5",
  titleView: <div className={staticClasses.Title}>LSFG-VK RP5</div>,
  content: <Content />,
  icon: <span>⚡</span>,
}));
