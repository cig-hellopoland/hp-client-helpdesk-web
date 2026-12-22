import getConfig from 'next/config';

export function isBiledoEnabled() {
  const runtime = getConfig();
  const config = runtime && runtime.publicRuntimeConfig;
  return !config || config.biledoEnabled !== false;
}

export function allowMenuItem(item) {
  return item.feature !== 'biledo' || isBiledoEnabled();
}
