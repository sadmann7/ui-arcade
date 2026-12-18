import { expect, test } from "vitest";

import {
  attack,
  challenge,
  change,
  damage,
  type FieldId,
  fields,
  initialFight,
  maxHearts,
  maxHp,
  phases,
  retry,
} from "./fight";

const solution = {
  handle: "Boozy7",
  mail: "m+e@boo.test",
  job: "Bat Bureau",
  birthday: "2028-02-29",
  password: ["Ghost", 4, 5, "👻", "🦇"].join(""),
  answer: "OOBOOB!",
  code: "487125",
  terms: "0,2",
};

test("accepts either order and forgets each answer when the hit lands", () => {
  let fight = initialFight;
  for (const pair of phases) {
    for (const field of pair.toReversed()) {
      const next = attack(change(fight, field, solution[field]));
      expect(next.hits).toBe(fight.hits + 1);
      expect(next.entries).toEqual({});
      expect(next.hearts).toBe(maxHearts);
      fight = next;
    }
  }
  expect(fight.hits * damage).toBe(maxHp);
  expect(fields(fight)).toEqual([]);
});

test("each empty field fails and each mutation survives deleting text", () => {
  for (const field of phases.flat()) {
    const before = challenge(field);
    expect(before.error).toBeTruthy();
    const changed = change(initialFight, field, solution[field]);
    const after = challenge(field, changed.entries[field]);
    expect(after.error).toBe("");
    if (field !== "terms") expect(after.hint).not.toBe(before.hint);
    const erased = change(changed, field, "");
    expect(challenge(field, erased.entries[field]).hint).toBe(after.hint);
  }
});

test("a miss shuffles, two hits heal, and a retry only rolls back this phase", () => {
  let fight = attack(initialFight);
  expect(fields(fight)).toEqual(["mail", "handle"]);
  expect(fight.hearts).toBe(2);
  fight = attack(
    change(change(fight, "handle", solution.handle), "mail", solution.mail),
  );
  expect(fight.hearts).toBe(3);
  expect(fight.hits).toBe(2);
  fight = attack(change(fight, "job", solution.job));
  expect(fight.hits).toBe(3);
  fight = change(fight, "birthday", solution.birthday);
  for (let i = 0; i < 3; i++) fight = attack(fight, true);
  expect(fight.hearts).toBe(0);
  expect(fight.entries).toEqual({});
  expect(retry(fight)).toMatchObject({
    phase: 1,
    hits: 2,
    hearts: 3,
    entries: {},
  });
});

test.each<[FieldId, string]>([
  ["handle", "ghost5"],
  ["handle", "spooky"],
  ["mail", "ghost@boo.test"],
  ["job", "Night Watch"],
  ["birthday", "2028-02-28"],
  ["answer", "BOOBOO!"],
  ["code", "481725"],
  ["terms", "0,1,2"],
])("rejects a near miss for %s", (field, value) => {
  expect(
    challenge(field, { value, revealed: value.length }).error,
  ).toBeTruthy();
});

test.each([
  ["one emoji", solution.password.replace("👻🦇", "👩🏽‍🚀"), "at least two"],
  ["four emoji", solution.password + "👻🦇", "isn’t prime"],
  ["a digit sum of eight", solution.password.replace("5", "4"), "add up to 9"],
  ["no capital", solution.password.toLowerCase(), "capital"],
])("rejects %s in the password puzzle", (_, value, reason) => {
  expect(
    challenge("password", { value, revealed: value.length }).error,
  ).toContain(reason);
});

test("counts a multi-part emoji as one character", () => {
  const value = "Ghost9👩🏽‍🚀🏳️‍🌈";
  expect(challenge("password", { value, revealed: value.length }).error).toBe(
    "",
  );
});
