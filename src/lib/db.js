export function newId(prefix = "usr") {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const rand = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${rand}`;
}
