import { z } from "zod";
import { normalizePhoneNumber, PHONE_COUNTRIES } from "./phone-number";
import { stateValues } from "./nigerian-states";

export const businessTypes = [
  "Restaurant",
  "Buka",
  "Home kitchen",
  "Chef",
  "Bakery",
  "Caterer",
  "Food truck",
  "Drinks",
] as const;
export const contactTopics = [
  "Discovering food",
  "Joining as a business",
  "Partnerships",
  "Careers",
  "Something else",
] as const;
const personName = z
  .string()
  .trim()
  .min(2, "Enter at least 2 characters for your name.")
  .max(80, "Keep your name under 80 characters.");
const email = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254, "This email address is too long.");

export const joinSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Enter your business name.")
    .max(100, "Keep the business name under 100 characters."),
  businessType: z
    .string()
    .refine(
      (value) => businessTypes.some((type) => type === value),
      "Choose a business type.",
    ),
  city: z.enum(stateValues),
  neighbourhood: z
    .string()
    .trim()
    .min(2, "Enter your neighbourhood.")
    .max(100, "Keep the neighbourhood under 100 characters."),
  description: z
    .string()
    .trim()
    .min(15, "Tell us a little more about your food (at least 15 characters).")
    .max(1500, "Keep your description under 1,500 characters."),
  ownerName: personName,
  email,
  phone: z
    .object({
      country: z.enum(PHONE_COUNTRIES.map(({ country }) => country)),
      number: z.string(),
    })
    .transform(({ number, country }, context) => {
      const phone = normalizePhoneNumber(number, country);
      if (phone) return phone;
      context.addIssue({
        code: "custom",
        message: "Enter a valid phone number.",
      });
      return z.NEVER;
    }),
  acknowledgement: z
    .boolean()
    .refine(Boolean, "Please confirm that you understand this is a preview."),
});
export type JoinValues = z.infer<typeof joinSchema>;
export type JoinFormValues = z.input<typeof joinSchema>;
export const kitchenFields = [
  "businessName",
  "businessType",
  "city",
  "neighbourhood",
  "description",
] as const;

export const contactSchema = z.object({
  name: personName,
  email,
  topic: z.enum(contactTopics),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters so we can understand your message.")
    .max(3000, "Keep your message under 3,000 characters."),
});
export type ContactValues = z.infer<typeof contactSchema>;
export const checkoutSchema = z
  .object({
    name: personName,
    address: z
      .string()
      .trim()
      .max(300, "Keep the address under 300 characters."),
    method: z.enum(["pickup", "delivery"]),
  })
  .superRefine((value, context) => {
    if (value.method === "delivery" && value.address.length < 10)
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["address"],
        message:
          "Enter a delivery address with street, neighbourhood and city.",
      });
  });
export type CheckoutValues = z.infer<typeof checkoutSchema>;
export const searchSchema = z.object({
  query: z.string().trim().max(200, "Keep your search under 200 characters."),
  city: z.enum(stateValues),
});
export type SearchValues = z.infer<typeof searchSchema>;
export const mealSchema = z.object({
  budget: z.enum(["2000", "5000", "10000", "20000"]),
  mood: z.enum([
    "Comfort",
    "Spicy",
    "Healthy",
    "Treat",
    "Quick",
    "Something new",
  ]),
  distance: z.enum(["nearby", "anywhere"]),
});
export type MealValues = z.infer<typeof mealSchema>;
