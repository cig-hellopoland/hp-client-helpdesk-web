// Odczyt po stronie serwera Next. Do przeglądarki przekazujemy wyłącznie boolean.
function resolveBiledoEnabled(envValue, configValue) {
  const value = envValue === undefined ? configValue : envValue;
  // Zachowaj działanie istniejących instalacji, jeżeli nie mają jeszcze przełącznika.
  if (value === undefined) return true;
  return value === true || value === 1 || /^(true|1)$/i.test(String(value).trim());
}

module.exports = resolveBiledoEnabled;
