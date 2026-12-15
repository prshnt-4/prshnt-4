import * as simpleIcons from "simple-icons";
import { luminance } from "./theme.mjs";

const custom = {
  "custom-simulink": {
    title: "Simulink",
    hex: "E2A03F",
    path: "M3 6h8v5H8.5v2H11v5H3V13h2.5v-2H3V6zm10 0h8v12h-8v-2.2h5.6V8.2H13V6z"
  },
  "custom-plc": {
    title: "PLC",
    hex: "2196F3",
    path: "M3 5h18v14H3V5zm2 2v10h3V7H5zm5 0v2h4V7h-4zm0 4v2h6v-2h-6zm0 4v2h8v-2h-8z"
  },
  "custom-scada": {
    title: "SCADA",
    hex: "22D3EE",
    path: "M4 6h16v8H4V6zm2 2v4h12V8H6zm-1 9h3v2H5v-2zm5 0h9v2H10v-2z"
  },
  "custom-pcb": {
    title: "PCB",
    hex: "16A34A",
    path: "M4 4h6v4H8v3h4V8h2V4h6v6h-4v2h4v8h-6v-4h-2v4H4v-8h4v-2H4V4zm2 2v2h2V6H6zm10 0v2h2V6h-2zm-8 12v2h2v-2H8zm10 0v2h2v-2h-2z"
  },
  "custom-ansys": {
    title: "ANSYS",
    hex: "FFB71B",
    path: "M4 18h3.2L12 6h3.4L20 18h-3.3l-.8-2.2H8.1L7.3 18H4zm5.2-4.4h5.6L12 8.7 9.2 13.6z"
  },
  "custom-pvsyst": {
    title: "PVsyst",
    hex: "F59E0B",
    path: "M4 16l8-10 8 10h-3l-5-6.2L7 16H4zm2 2h12v2H6v-2z"
  }
};

const bySlug = new Map();
for (const value of Object.values(simpleIcons)) {
  if (value && typeof value === "object" && value.slug && value.path) {
    bySlug.set(value.slug, value);
  }
}

export function getIcon(slug) {
  if (custom[slug]) {
    return custom[slug];
  }
  return bySlug.get(slug) ?? null;
}

export function iconFill(hex, theme) {
  const color = hex.startsWith("#") ? hex : `#${hex}`;
  const lum = luminance(color);
  if (theme.mode === "dark" && lum < 0.18) {
    return theme.text;
  }
  if (theme.mode === "light" && lum > 0.82) {
    return theme.text;
  }
  return color;
}

export function renderIcon(icon, x, y, size, fill) {
  const scale = size / 24;
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="${icon.path}" fill="${fill}"/></g>`;
}

export function socialIcon(kind) {
  const map = {
    github: "github",
    linkedin: "linkedin",
    instagram: "instagram",
    email: "gmail",
    portfolio: "googlechrome"
  };
  if (kind === "email") {
    return {
      title: "Email",
      hex: "2196F3",
      path: "M2 6h20v12H2V6zm2 1.4L12 13l8-5.6V8l-8 5.6L4 8V7.4z"
    };
  }
  if (kind === "portfolio") {
    return {
      title: "Portfolio",
      hex: "22D3EE",
      path: "M4 7h16v12H4V7zm8-3l2 3H6l2-3h4zm-6 6h4v2H6v-2zm6 0h6v2h-6v-2z"
    };
  }
  return getIcon(map[kind]);
}
