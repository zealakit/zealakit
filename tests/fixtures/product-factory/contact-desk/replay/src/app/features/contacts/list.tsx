import { useTranslation } from "@/hooks/use-i18n";
import { contacts } from "@/lib/constants/sample-contacts";
import { contactsCsv } from "./csv";

export function ContactsList() {
  const { t } = useTranslation();
  const download = `data:text/csv;charset=utf-8,${encodeURIComponent(contactsCsv())}`;

  return (
    <section aria-labelledby="contacts-title">
      <div className="directory-heading">
        <div>
          <h1 id="contacts-title">{t("common:CONTACTS_TITLE")}</h1>
          <p>{t("common:CONTACTS_DESCRIPTION")}</p>
        </div>
        <a className="export-link" href={download} download="contacts.csv">
          {t("action:EXPORT_CONTACTS")}
        </a>
      </div>
      <div className="table-frame">
        <table aria-labelledby="contacts-title">
          <thead>
            <tr>
              <th scope="col">{t("field:CONTACT_NAME")}</th>
              <th scope="col">{t("field:CONTACT_COMPANY")}</th>
              <th scope="col">{t("field:CONTACT_EMAIL")}</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map(({ name, company, email }) => (
              <tr key={email}>
                <th scope="row">{name}</th>
                <td>{company}</td>
                <td>
                  <a href={`mailto:${email}`}>{email}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
