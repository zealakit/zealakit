import { contacts } from "@/lib/constants/sample-contacts";

export function contactsCsv(): string {
  const rows = [
    ["Name", "Company", "Email"],
    ...contacts.map(({ name, company, email }) => [name, company, email]),
  ];
  return (
    rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n") +
    "\r\n"
  );
}
