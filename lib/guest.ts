export const GENDERS = [
  ["female", "Female"],
  ["male", "Male"],
  ["other", "Other"],
  ["undisclosed", "Prefer not to say"],
] as const;

export type Gender = (typeof GENDERS)[number][0];

export type LeadGuest = { full_name: string; id_number: string; age: number; gender: Gender };

export const genderLabel = (value: string) => GENDERS.find(([v]) => v === value)?.[1] ?? value;
