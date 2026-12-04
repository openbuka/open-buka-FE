"use client";
import { useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, CheckCircle2, Download } from "lucide-react";
import {
  FormProvider,
  Controller,
  useForm,
  useFormContext,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PhoneInput } from "@/components/ui/phone-input";
import { FormControl, FormCheckbox } from "./form-control";
import { DEFAULT_PHONE_COUNTRY } from "@/lib/phone-number";
import { stateOptions } from "@/lib/nigerian-states";
import {
  businessTypes,
  contactTopics,
  joinSchema,
  kitchenFields,
  contactSchema,
  type JoinValues,
  type JoinFormValues,
  type ContactValues,
} from "@/lib/form-schemas";

function download(data: object, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}
function ApplicationPhoneField() {
  const id = useId();
  const { control, formState } = useFormContext<JoinFormValues>();
  return (
    <Controller
      control={control}
      name="phone"
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>Phone number</FieldLabel>
          <PhoneInput
            id={id}
            name={field.name}
            ref={field.ref}
            value={field.value}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
            required
            disabled={!formState.isReady}
            aria-invalid={fieldState.invalid}
            aria-describedby={fieldState.error ? `${id}-error` : undefined}
          />
          {fieldState.error && (
            <FieldError id={`${id}-error`} errors={[fieldState.error]} />
          )}
        </Field>
      )}
    />
  );
}
export function JoinForm() {
  const params = useSearchParams();
  const types: Record<string, string> = {
    restaurant: "Restaurant",
    buka: "Buka",
    "home-kitchen": "Home kitchen",
    chef: "Chef",
    bakery: "Bakery",
    caterer: "Caterer",
    "food-truck": "Food truck",
    drinks: "Drinks",
  };
  return <JoinFields initialType={types[params.get("type") || ""] || ""} />;
}
function JoinFields({ initialType }: { initialType: string }) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<JoinValues | null>(null);
  const form = useForm<JoinFormValues, unknown, JoinValues>({
    resolver: zodResolver(joinSchema),
    mode: "onSubmit",
    defaultValues: {
      businessName: "",
      businessType: initialType,
      city: "Abuja",
      neighbourhood: "",
      description: "",
      ownerName: "",
      email: "",
      phone: { country: DEFAULT_PHONE_COUNTRY, number: "" },
      acknowledgement: false,
    },
  });
  const submit = form.handleSubmit(
    (values) => {
      form.reset({ ...values, phone: form.getValues("phone") });
      setDraft(values);
    },
    (errors) => {
      const first = kitchenFields.find((name) => errors[name]);
      if (first) {
        setStep(1);
        requestAnimationFrame(() => form.setFocus(first));
      }
    },
  );
  if (draft)
    return (
      <div className="form-success">
        <CheckCircle2 size={46} />
        <h2 tabIndex={-1} ref={focusHeading}>
          A good start for {draft.businessName}.
        </h2>
        <p>
          Your application preview is ready. Download a copy to keep it. This
          demo hasn’t sent your details to OpenBuka or created a business
          account.
        </p>
        <div className="button-row">
          <Button
            onClick={() =>
              download(draft, "openbuka-business-application.json")
            }
          >
            <Download size={17} />
            Download application
          </Button>
          <Button
            variant="link"
            onClick={() => {
              setDraft(null);
              setStep(1);
              requestAnimationFrame(() => form.setFocus("businessName"));
            }}
          >
            Edit application
          </Button>
        </div>
      </div>
    );
  return (
    <FormProvider {...form}>
      <form
        className="stack-form"
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          if (step === 1) {
            if (await form.trigger([...kitchenFields], { shouldFocus: true })) {
              setStep(2);
              requestAnimationFrame(() => form.setFocus("ownerName"));
            } else {
              const first = kitchenFields.find(
                (name) => form.getFieldState(name).invalid,
              );
              if (first) requestAnimationFrame(() => form.setFocus(first));
            }
          } else await submit(event);
        }}
      >
        <p className="eyebrow">
          STEP {step} OF 2 ·{" "}
          {step === 1 ? "YOUR KITCHEN" : "A LITTLE ABOUT YOU"}
        </p>
        <div hidden={step !== 1}>
          <div className="stack-form">
            <FormControl
              name="businessName"
              label="Business name"
              placeholder="The name people will remember"
              autoComplete="organization"
              maxLength={100}
            />
            <div className="form-row">
              <FormControl
                kind="select"
                name="businessType"
                label="What kind of business?"
                placeholder="Select a type"
                options={businessTypes}
              />
              <FormControl
                kind="select"
                name="city"
                label="State"
                options={stateOptions}
              />
            </div>
            <FormControl
              name="neighbourhood"
              label="Neighbourhood"
              placeholder="e.g. Wuse 2"
              maxLength={100}
            />
            <FormControl
              kind="textarea"
              name="description"
              label="What makes your food special?"
              placeholder="Tell us about your food and the people behind it."
              maxLength={1500}
            />
            <Button type="submit" className="full">
              Continue
              <ArrowUpRight size={17} />
            </Button>
          </div>
        </div>
        <div hidden={step !== 2}>
          <div className="stack-form">
            <FormControl
              name="ownerName"
              label="Your name"
              autoComplete="name"
              placeholder="First and last name"
              maxLength={80}
            />
            <FormControl
              name="email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@yourkitchen.com"
            />
            <ApplicationPhoneField />
            <FormCheckbox
              name="acknowledgement"
              label="I understand this is an application preview. My details will only be included in the copy I download."
            />
            <Button type="submit" className="full">
              Create my application preview
              <ArrowUpRight size={17} />
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={() => {
                setStep(1);
                requestAnimationFrame(() => form.setFocus("businessName"));
              }}
            >
              Back to your kitchen
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
export function ContactForm() {
  const [draft, setDraft] = useState<ContactValues | null>(null);
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onSubmit",
    defaultValues: {
      name: "",
      email: "",
      topic: "Discovering food",
      message: "",
    },
  });
  if (draft)
    return (
      <div className="form-success">
        <CheckCircle2 size={42} />
        <h2 tabIndex={-1} ref={focusHeading}>
          Your message is ready.
        </h2>
        <p>
          The preview has no connected support inbox. Download your message to
          keep it; nothing has been sent.
        </p>
        <Button onClick={() => download(draft, "openbuka-message.json")}>
          <Download size={17} />
          Download message
        </Button>
        <Button
          variant="link"
          style={{ display: "flex", marginTop: 20 }}
          onClick={() => {
            form.reset();
            setDraft(null);
            requestAnimationFrame(() => form.setFocus("name"));
          }}
        >
          Write another message
        </Button>
      </div>
    );
  return (
    <FormProvider {...form}>
      <form
        className="stack-form"
        noValidate
        onSubmit={form.handleSubmit(setDraft)}
      >
        <FormControl
          name="name"
          label="Your name"
          placeholder="What should we call you?"
          autoComplete="name"
          maxLength={80}
        />
        <FormControl
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <FormControl
          kind="select"
          name="topic"
          label="What’s on your mind?"
          options={contactTopics}
        />
        <FormControl
          kind="textarea"
          name="message"
          label="Your message"
          placeholder="We’re listening."
          maxLength={3000}
        />
        <p className="subtle-note">
          This preview prepares a downloadable message. It does not send an
          email.
        </p>
        <Button type="submit" className="full">
          Prepare my message
          <ArrowUpRight size={18} />
        </Button>
      </form>
    </FormProvider>
  );
}
export function StorageControls() {
  const { clearStoredItems, notify } = useApp();
  return (
    <Button
      variant="secondary"
      onClick={() => {
        clearStoredItems();
        notify("Your wishlist and bag have been cleared.");
      }}
    >
      Clear my wishlist and bag
    </Button>
  );
}
