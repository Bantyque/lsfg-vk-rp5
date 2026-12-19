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
};
type State = {
  installed: boolean;
  layer_available: boolean;
  settings: Settings;
  dll: string | null;
};
type Result = { ok: boolean; detail: string };
type Check = { label: string; ok: boolean; detail: string };

const getState = callable<[], State>("get_state");
const install = callable<[], Result>("install");
const uninstall = callable<[], Result>("uninstall");
const saveSettings = callable<[settings: Settings], Settings>("save_settings");
const diagnose = callable<[], Check[]>("diagnose");

const LAUNCH = "~/lsfg %command%";
// dropdown keys are strings: a numeric 0 can be treated as "nothing selected"
const MULTIPLIERS = ["2", "3", "4"].map((m) => ({ data: m, label: `${m}×` }));
const BASE_FPS = [
  { data: "0", label: "Off" },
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

function Content() {
  const [state, setState] = useState<State | null>(null);
  const [msg, setMsg] = useState("");
  const [checks, setChecks] = useState<Check[]>([]);
  const timer = useRef<number>(0);

  const refresh = async () => setState(await getState());
  useEffect(() => {
    refresh();
  }, []);

  if (!state) return <PanelSection title="LSFG-VK RP5">Loading…</PanelSection>;
  const s = state.settings;

  const change = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch };
    setState({ ...state, settings: next });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      await saveSettings(next);
      setMsg("Saved. Applies on next game launch.");
    }, 400);
  };

  const running = (Router as any).MainRunningApp;
  const setForRunning = () => {
    const api = (window as any).SteamClient?.Apps?.SetAppLaunchOptions;
    if (!running || !api) {
      setMsg("Start a game and open the plugin from its menu.");
      return;
    }
    api(Number(running.appid), LAUNCH);
    setMsg(`Launch options set for "${running.display_name}": ${LAUNCH}`);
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
            {running ? `Set for "${running.display_name}"` : "Set for running game"}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title="Settings">
        <PanelSectionRow>
          <DropdownItem
            label="Frame multiplier"
            rgOptions={MULTIPLIERS}
            selectedOption={String(s.multiplier)}
            onChange={(o) => change({ multiplier: Number(o.data) })}
          />
        </PanelSectionRow>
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
        <PanelSectionRow>
          <ToggleField
            label="Performance mode"
            checked={s.performance_mode}
            onChange={(v: boolean) => change({ performance_mode: v })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField
            label="FP16"
            description="Turn off if you see artifacts"
            checked={s.fp16}
            onChange={(v: boolean) => change({ fp16: v })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label="Base FPS limit"
            description="Added to ~/lsfg (DXVK_FRAME_RATE). Only works for DXVK games (D3D9-11 via Proton)"
            rgOptions={BASE_FPS}
            selectedOption={String(s.base_fps)}
            onChange={(o) => change({ base_fps: Number(o.data) })}
          />
        </PanelSectionRow>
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
