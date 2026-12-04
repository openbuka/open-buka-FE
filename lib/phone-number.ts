import parsePhoneNumber, {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js/min";
import { countryNamesByCode } from "./country-names";

export const DEFAULT_PHONE_COUNTRY: CountryCode = "NG";
export type PhoneDraft = { country: CountryCode; number: string };

const regionNames = {
  ...countryNamesByCode,
  AC: "Ascension Island",
  TA: "Tristan da Cunha",
  XK: "Kosovo",
};
export const PHONE_COUNTRIES = getCountries()
  .map((country) => ({
    country,
    name: regionNames[country],
    callingCode: getCountryCallingCode(country),
  }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

function parseEnteredNumber(value: string, country: CountryCode) {
  const text = value.trim().replace(/^00/, "+");
  if (text.length > 40 || !/^\+?[\d(). -]+$/.test(text)) return;
  const parsed = parsePhoneNumber(text, {
    defaultCountry: country,
    extract: false,
  });
  if (!parsed || parsed.isNonGeographic() || !parsed.isPossible()) return;
  if (!/^\+[1-9]\d{1,14}$/.test(parsed.number)) return;
  if (
    !text.startsWith("+") &&
    parsed.countryCallingCode !== getCountryCallingCode(country)
  )
    return;
  return parsed;
}

export function normalizePhoneNumber(
  value: string,
  country = DEFAULT_PHONE_COUNTRY,
) {
  return parseEnteredNumber(value, country)?.number;
}

export function phoneSubmissionValue(draft: PhoneDraft) {
  return normalizePhoneNumber(draft.number, draft.country) ?? "";
}

export function phoneDraftFromValue(
  value: string,
  fallbackCountry = DEFAULT_PHONE_COUNTRY,
): PhoneDraft {
  if (/^\s*(\+|00)/.test(value)) {
    const parsed = parseEnteredNumber(value, fallbackCountry);
    if (parsed) {
      const country =
        parsed.country ??
        (getCountryCallingCode(fallbackCountry) === parsed.countryCallingCode
          ? fallbackCountry
          : parsed.getPossibleCountries()[0]);
      if (country) {
        const national = parsed
          .formatInternational()
          .slice(parsed.countryCallingCode.length + 1)
          .trim();
        return { country, number: national };
      }
    }
  }
  return { country: fallbackCountry, number: value };
}
