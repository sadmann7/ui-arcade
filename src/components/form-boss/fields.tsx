import { Button } from "@ui-sdk/react/button";
import {
  Checkbox,
  CheckboxGroup,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { OTPInput, OTPInputGroup, OTPInputSlot } from "@ui-sdk/react/otp-input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";

import {
  challenge,
  clauses,
  damage,
  type FieldId,
  type Fight,
  jobs,
  labels,
} from "@/lib/form-boss/fight";

import styles from "./form-boss.module.css";

interface ChallengeProps {
  field: FieldId;
  fight: Fight;
  onChange: (value: string) => void;
}

export function Challenge({ field, fight, onChange }: ChallengeProps) {
  if (field === fight.sealed) {
    return (
      <div className={styles.sealed}>
        <span>✓ {labels[field]} accepted</span>
        <span className="self-center whitespace-nowrap">−{damage} HP</span>
      </div>
    );
  }

  const entry = fight.entries[field];
  const hint =
    field === "terms" && fight.sealed === "code"
      ? "Check only the two true claims about 487125."
      : challenge(field, entry).hint;
  const error = fight.error?.field === field ? fight.error.message : "";
  return (
    <Field
      invalid={!!error}
      data-field={field}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <FieldLabel className="text-[15px] leading-5 font-semibold">
        {labels[field]}
      </FieldLabel>
      <Control
        field={field}
        hint={hint}
        value={entry?.value ?? ""}
        onChange={onChange}
      />
      <FieldDescription className={styles.hint}>{hint}</FieldDescription>
      {error && (
        <FieldError match className={styles.error}>
          {error}
        </FieldError>
      )}
    </Field>
  );
}

interface ControlProps {
  hint: string;
  field: FieldId;
  value: string;
  onChange: (value: string) => void;
}

function Control({ field, hint, value, onChange }: ControlProps) {
  switch (field) {
    case "job":
      return (
        <Select
          required
          items={jobs}
          placeholder="Choose an occupation"
          value={value || null}
          onValueChange={(job) => onChange(job ?? "")}
        >
          <SelectTrigger className={styles.control}>
            <SelectValue />
            <svg aria-hidden="true" width="16" height="10" viewBox="0 0 16 10">
              <path
                d="m2 2 6 6 6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </SelectTrigger>
          <SelectContent sideOffset={6} className={styles.choices}>
            {jobs.map((job) => (
              <SelectItem key={job} value={job}>
                {job}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "birthday":
      return (
        <DatePicker
          defaultMonth="2028-02"
          locale="en-US"
          required
          value={value || null}
          onValueChange={(date) =>
            onChange(typeof date === "string" ? date : "")
          }
        >
          <div className={styles.control}>
            <DatePickerInput
              placeholder="MM/DD/YYYY"
              autoComplete="off"
              spellCheck={false}
            />
            <DatePickerTrigger aria-label="Open calendar">
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M2 4h16v14H2zM6 1v6m8-6v6M2 9h16" />
              </svg>
            </DatePickerTrigger>
          </div>
          <DatePickerContent sideOffset={6} className={styles.calendar}>
            <div className="flex items-center justify-between font-semibold">
              <CalendarPrevious>‹</CalendarPrevious>
              <CalendarHeading />
              <CalendarNext>›</CalendarNext>
            </div>
            <CalendarGrid>
              <CalendarWeekdays>
                {(index) => <CalendarWeekday index={index} />}
              </CalendarWeekdays>
              <CalendarWeeks>
                {(cell) => <CalendarDay value={cell.date} />}
              </CalendarWeeks>
            </CalendarGrid>
          </DatePickerContent>
        </DatePicker>
      );
    case "password":
      return (
        <div className="flex flex-wrap gap-2">
          <PasswordInput
            className={styles.control}
            required
            autoComplete="off"
            defaultVisible
            value={value}
            onValueChange={onChange}
          >
            <PasswordInputControl
              placeholder="Make one up"
              maxLength={128}
              autoCapitalize="off"
              spellCheck={false}
              autoCorrect="off"
            />
            <PasswordInputToggle aria-label="Show fake password">
              {(state) => (
                <svg
                  aria-hidden="true"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {state.visible && <path d="m3 3 18 18" />}
                </svg>
              )}
            </PasswordInputToggle>
          </PasswordInput>
          {["👻", "🦇", "💀"].map((emoji) => (
            <Button
              key={emoji}
              aria-label={`Add ${emoji} emoji`}
              className={styles.emoji}
              onClick={() => onChange(value + emoji)}
              disabled={value.length >= 127}
            >
              {emoji}
            </Button>
          ))}
        </div>
      );
    case "code":
      return (
        <OTPInput
          maxLength={6}
          autoComplete="off"
          inputMode="numeric"
          pattern="digits"
          required
          value={value}
          onValueChange={onChange}
        >
          <OTPInputGroup className="grid grid-cols-6 gap-2">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <OTPInputSlot
                key={index}
                index={index}
                className={styles.digit}
              />
            ))}
          </OTPInputGroup>
        </OTPInput>
      );
    case "terms":
      return (
        <CheckboxGroup
          required
          value={value ? value.split(",") : []}
          onValueChange={(terms) => onChange(terms.join(","))}
        >
          {clauses.map((clause, index) => (
            <label
              key={clause}
              className="flex min-h-10 cursor-pointer items-center gap-3 text-[15px]"
            >
              <Checkbox
                value={String(index)}
                aria-description={index === 0 ? hint : undefined}
                className={styles.check}
              >
                <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
              </Checkbox>
              {clause}
            </label>
          ))}
        </CheckboxGroup>
      );
    default:
      return (
        <Input
          className={styles.control}
          type={field === "mail" ? "email" : "text"}
          required
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={96}
          value={value}
          onValueChange={onChange}
          placeholder={
            {
              handle: "Choose a username",
              mail: "you@boo.test",
              answer: "Enter the echo",
            }[field]
          }
        />
      );
  }
}
