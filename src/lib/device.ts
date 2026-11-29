import type { DeviceCaps } from './quality';

export function readDeviceCaps(): DeviceCaps {
  const probe = document.createElement('canvas').getContext('webgl2');
  let renderer = '';
  if (probe) {
    const info = probe.getExtension('WEBGL_debug_renderer_info');
    renderer = String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    webgl2: !!probe,
    softwareRenderer: /swiftshader|llvmpipe|software|basic render/i.test(renderer),
    cores: nav.hardwareConcurrency || 4,
    memoryGb: nav.deviceMemory ?? 8,
    coarsePointer: matchMedia('(pointer: coarse)').matches,
    width: window.innerWidth,
    saveData: !!nav.connection?.saveData,
  };
}
