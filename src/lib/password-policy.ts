/**
 * The one rule for new passwords, shown on signup, reset and change. Mirrors the API's
 * `app/utils/password_policy.py`; change both together. Sign-in is never checked.
 */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const PASSWORD_HINT = `At least ${PASSWORD_MIN} characters. No special mix needed: a short sentence works well. Common passwords are refused.`;

/** Lower case. Hand-curated, not a breach corpus. */
export const COMMON_PASSWORDS: ReadonlySet<string> = new Set(`
0987654321 11223344 112233445566 12121212 123123123 123321123 123454321 123456123
12345678 123456780 123456789 1234567890 1234567891 12345678910 123456789a 12345678a
12345679 123456qwerty 1234abcd 123abc123 123qweasd 147258369 1q2w3e4r 1q2w3e4r5t
1qaz2wsx 1qazxsw2 87654321 987654321 a12345678 a123456789 abc12345 abc123456
abc123abc abcd1234 abcd@1234 abcdefg1 abcdefgh admin123 admin1234 admin@123
administrator allah786 arsenal123 asdf1234 asdfghjk asdfghjkl autumn2025 baseball
baseball1 basketball batman123 bismillah bismillah1 changeme changeme1 changeme123
charlie1 chelsea123 computer computer1 default1 dragon123 football football1
freedom1 guest123 hello123 hello1234 helloworld iloveu123 iloveyou iloveyou1
iloveyou2 india123 internet internet1 jennifer jessica1 jobsynk1 jobsynk123
jobsynk@123 jobsynkai jordan23 karachi123 killer123 lahore123 letmein!1 letmein1
letmein123 liverpool liverpool1 login123 master123 michael1 michelle monkey123
mypassword mypassword1 newpassword p@ssw0rd p@ssw0rd! p@ssw0rd1 p@ssword p@ssword1
pa55w0rd pa55word pakistan pakistan1 pakistan123 pass1234 pass@123 pass@1234
passpass passw0rd passw0rd! passw0rd1 password password! password01 password1
password1! password11 password12 password123 password123! password1234 password2 password2023
password2024 password2025 password2026 password99 password@123 pokemon123 princess princess1
q1w2e3r4 q1w2e3r4t5 qazwsxedc qweasdzxc qwer1234 qwerty1! qwerty12 qwerty123
qwerty123! qwerty1234 qwerty12345 qwertyqwerty qwertyui qwertyuiop resume123 resume1234
root1234 secret123 shadow123 spring2025 spring2026 starwars starwars1 summer123
summer2024 summer2025 summer2026 sunshine sunshine1 superman superman1 temp1234
test1234 test@123 testtest trustno1 user1234 welcome1 welcome1! welcome12
welcome123 welcome@123 whatever whatever1 winter2024 winter2025 winter2026 zaq12wsx
zxcvbnm1 zxcvbnm123
`.trim().split(/\s+/));

// Count characters as the API does (code points, not UTF-16 units).
const length = (value: string) => Array.from(value).length;
const longEnough = (p: string) => length(p.trim()) >= PASSWORD_MIN;
const notRepeated = (p: string) => new Set(Array.from(p.trim().toLowerCase())).size > 1;
const notCommon = (p: string) => !COMMON_PASSWORDS.has(p.trim().toLowerCase());

/** Checklist shown while typing. */
export const passwordRules = [
  { key: "length", label: `At least ${PASSWORD_MIN} characters`, test: longEnough },
  { key: "repeated", label: "Not one repeated character", test: notRepeated },
  { key: "common", label: "Not a common password", test: notCommon },
];

/** Why this may not be used as a new password, or null. Same wording as the API. */
export function passwordProblem(password: string): string | null {
  if (length(password) > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  if (!password.trim()) return "The password cannot be blank.";
  if (!longEnough(password)) return `Use at least ${PASSWORD_MIN} characters, not counting spaces at the start or end.`;
  if (!notRepeated(password)) return "Do not repeat a single character.";
  if (!notCommon(password)) return "That password is too common. Choose another one.";
  return null;
}
