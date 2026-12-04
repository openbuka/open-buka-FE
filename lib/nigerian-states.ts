// Abuja is the existing catalogue, URL and storage value for the FCT.
export const stateValues = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "Abuja",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export type NigerianState = (typeof stateValues)[number];

export function stateLabel(state: string) {
  return state === "Abuja" ? "FCT (Abuja)" : state;
}

export const stateOptions = stateValues.map((value) => ({
  value,
  label: stateLabel(value),
}));

export function normalizeState(value: unknown) {
  if (typeof value !== "string") return undefined;
  const name = value.trim().toLowerCase();
  if (["fct", "fct (abuja)", "federal capital territory"].includes(name)) {
    return "Abuja";
  }
  return stateValues.find((state) => state.toLowerCase() === name);
}
