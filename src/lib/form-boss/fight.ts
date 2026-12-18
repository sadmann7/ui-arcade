export const phases = [
  ["handle", "mail"],
  ["job", "birthday"],
  ["password", "answer"],
  ["code", "terms"],
] as const;

export type FieldId = (typeof phases)[number][number];

export const jobs = [
  "Night Watch",
  "Bat Bureau",
  "Day Care",
  "Bat Cave",
  "Broom Repair",
];

export const clauses = [
  "The first digit is even.",
  "The code contains a zero.",
  "The digits add up to 27.",
  "The code reads the same backward.",
];

export const labels = {
  handle: "Username",
  mail: "Email address",
  job: "Occupation",
  birthday: "Date of birth",
  password: "Fake password",
  answer: "Security answer",
  code: "Verification code",
  terms: "Terms and conditions",
};

export const taunts = [
  "Create an account? Over my dead body.",
  "I need two forms of imaginary ID.",
  "I ate your password manager.",
  "Your code was sent by carrier bat.",
];

export const maxHearts = 3;
export const damage = 10;
export const maxHp = phases.flat().length * damage;

interface Entry {
  value: string;
  revealed: number;
}

export interface Fight {
  phase: number;
  hearts: number;
  hits: number;
  turns: number;
  entries: Partial<Record<FieldId, Entry>>;
  sealed?: FieldId;
  damageDealt?: number;
  flipped: boolean;
  error?: { field: FieldId; message: string };
  notice: string;
}

export const initialFight: Fight = {
  phase: 0,
  hearts: maxHearts,
  hits: 0,
  turns: 0,
  entries: {},
  flipped: false,
  notice: "",
};

export function fields(fight: Fight) {
  const pair = phases[fight.phase] ?? [];
  return fight.flipped ? pair.toReversed() : pair;
}

export function change(fight: Fight, field: FieldId, value: string): Fight {
  const previous = fight.entries[field];
  const revealed = Math.max(previous?.revealed ?? 0, value.length);
  const entry = { value, revealed };
  const hint = challenge(field, entry).hint;
  return {
    ...fight,
    entries: { ...fight.entries, [field]: entry },
    notice:
      hint === challenge(field, previous).hint
        ? fight.notice
        : `New rule. ${hint}`,
    error: fight.error?.field === field ? undefined : fight.error,
  };
}

export function attack(fight: Fight, hasInvalidDate = false): Fight {
  const pending = fields(fight).filter((field) => field !== fight.sealed);
  const results = pending.map((field) => ({
    field,
    message:
      field === "birthday" && hasInvalidDate
        ? "Even vampires need a real date. Try MM/DD/YYYY."
        : challenge(field, fight.entries[field]).error,
  }));
  const hits = results.filter((result) => !result.message);
  const turns = fight.turns + 1;
  const flipped = !fight.flipped;
  if (!hits.length) {
    const miss =
      results.find(
        ({ field }) =>
          fight.entries[field]?.value ||
          (field === "birthday" && hasInvalidDate),
      ) ?? results[0];
    if (!miss) return fight;
    const hearts = fight.hearts - 1;
    return {
      ...fight,
      turns,
      hearts,
      flipped,
      error: miss,
      damageDealt: 0,
      entries: hearts ? fight.entries : {},
      notice: hearts
        ? `Lost one heart. ${hearts} left. Fields swapped.`
        : `${miss.message} Last heart lost.`,
    };
  }

  const isClear = hits.length === pending.length;
  const phase = fight.phase + Number(isClear);
  const sealed = isClear ? undefined : hits[0]?.field;
  const hearts = Math.min(maxHearts, fight.hearts + Number(hits.length === 2));
  const total = fight.hits + hits.length;
  const entries = { ...fight.entries };
  for (const hit of hits) delete entries[hit.field];
  const next = isClear ? `Phase ${phase + 1}.` : "Fields swapped.";
  const heal = hearts > fight.hearts ? " One heart restored." : "";
  return {
    phase,
    hearts,
    hits: total,
    damageDealt: hits.length * damage,
    turns,
    entries,
    sealed,
    flipped: !isClear && flipped,
    notice: `${hits.map(({ field }) => labels[field]).join(" and ")} accepted. ${maxHp - total * damage} boss HP left.${heal} ${phase === phases.length ? "Victory!" : next}`,
  };
}

export function retry(fight: Fight): Fight {
  return {
    ...initialFight,
    phase: fight.phase,
    hits: fight.phase * 2,
    turns: fight.turns + 1,
    notice: `Retrying phase ${fight.phase + 1} with three hearts.`,
  };
}

export function challenge(field: FieldId, entry?: Entry) {
  const { value = "", revealed = 0 } = entry ?? {};
  switch (field) {
    case "handle":
      return {
        hint:
          revealed < 4
            ? "Use at least four letters."
            : "Use 4+ letters with a double letter, then one digit.",
        error: !/^[a-z]{4,}[0-9]$/i.test(value)
          ? "Use four or more A–Z letters followed by one digit."
          : !/([a-z])\1/i.test(value)
            ? "Give me a double letter, like the oo in spooky."
            : "",
      };
    case "mail":
      return {
        hint:
          revealed < 3
            ? "Make up an address at @boo.test."
            : "Add a +tag before @boo.test. Ghosts love labels.",
        error: /^[a-z0-9]+\+[a-z0-9]+@boo\.test$/i.test(value)
          ? ""
          : "Try name+tag@boo.test with letters or numbers.",
      };
    case "job":
      return {
        hint: revealed
          ? "Both words start with B. The first one flies."
          : "Pick a job for a creature of the night.",
        error:
          value === "Bat Bureau"
            ? ""
            : "Your coworkers hang upside down. Both words start with B.",
      };
    case "birthday":
      return {
        hint: revealed
          ? "Only leap day in February 2028 will do."
          : "Pick a birthday in February 2028 that 2029 forgot.",
        error:
          value === "2028-02-29"
            ? ""
            : "I age once every four years. Try the last day of February 2028.",
      };
    case "password":
      return {
        hint:
          revealed < 4
            ? "Invent 8+ characters with a capital letter."
            : revealed < 8
              ? "8+ characters, a capital and digits totaling 9."
              : "8+ characters, a capital, digits totaling 9 and a prime number of emoji (2, 3, 5…).",
        error: passwordError(value),
      };
    case "answer":
      return {
        hint:
          revealed < 3
            ? "My pet ghost says BOO. What does the echo say?"
            : "Write BOO backward twice, then add an exclamation point.",
        error:
          value.toUpperCase() === "OOBOOB!"
            ? ""
            : "Two backward BOOs, no spaces, then an exclamation point.",
      };
    case "code":
      return {
        hint:
          revealed < 3
            ? "Enter 527184 backward."
            : "Reverse 527184, then swap the two middle digits.",
        error:
          value === "487125" ? "" : "Start with 481725. Trade places 3 and 4.",
      };
    case "terms":
      return {
        hint: "Check only the two true claims about the final code.",
        error:
          value === "0,2"
            ? ""
            : "Check the first digit and the sum. My lawyer made up the rest.",
      };
  }
}

function passwordError(value: string) {
  const characters = Array.from(new Intl.Segmenter().segment(value));
  if (characters.length < 8 || !/[A-Z]/.test(value))
    return "Use at least 8 characters and a capital A–Z.";
  const sum = (value.match(/\d/g) ?? []).reduce(
    (n, digit) => n + Number(digit),
    0,
  );
  if (sum !== 9) return "Your digits must add up to 9. A single 9 counts.";
  const emoji = characters.filter(({ segment }) =>
    /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(segment),
  ).length;
  if (emoji < 2) return "Add at least two emoji. One is a lonely number.";
  for (let i = 2; i * i <= emoji; i++) {
    if (emoji % i === 0) return "That emoji count isn’t prime. Try 2, 3 or 5.";
  }
  return "";
}
