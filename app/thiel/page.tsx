import Link from "next/link";
import savedAnswers from "@/data/thiel-answers.json";
import styles from "./thiel.module.css";

type Question = {
  key: keyof typeof savedAnswers;
  label: string;
  half?: boolean;
  links?: boolean;
};

const questions: Question[] = [
  { key: "firstName", label: "First Name", half: true },
  { key: "lastName", label: "Last Name", half: true },
  { key: "email", label: "Email" },
  { key: "dateOfBirth", label: "Date of Birth" },
  { key: "links", label: "Links", links: true },
  { key: "heardAbout", label: "How did you hear about the fellowship?" },
  { key: "country", label: "Country of Residence" },
  { key: "city", label: "City", half: true },
  { key: "state", label: "State/Province", half: true },
  { key: "isHometown", label: "Is this your hometown?" },
  { key: "educationStatus", label: "What is your educational status?" },
  { key: "homeschooled", label: "Were you homeschooled?" },
  { key: "workingOnNow", label: "What are you working on now?" },
  {
    key: "industry",
    label: "What industry would you categorize your company/project in?",
  },
  { key: "projectLink", label: "Project/Company Link", links: true },
  {
    key: "materialsNote",
    label: "Attach a deck, or any additional materials that help describe what you're up to.",
  },
  { key: "hasCofounders", label: "Do you have any eligible cofounders?" },
  ...(savedAnswers.hasCofounders === "Yes"
    ? [{ key: "cofounderDetails", label: "Cofounder details" } as const]
    : []),
  { key: "pastWork", label: "What cool stuff have you worked on in the past?" },
  {
    key: "problemInField",
    label: "What is the most important problem facing your field?",
  },
  {
    key: "problemOtherField",
    label: "What is the most important problem facing another field of work?",
  },
  {
    key: "obsession",
    label: "What are you currently obsessed with that is totally unrelated to your project?",
  },
  { key: "money", label: "How do you feel about money?" },
  { key: "scaredOf", label: "What are you scared of?" },
  { key: "tangibleWant", label: "Tell us something tangible you want." },
];

export default function ThielPage() {
  return (
    <div className={styles.root}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <p className={styles.eyebrow}>
            Draft for review · not submitted to the Fellowship
          </p>
          <Link href="/" className={styles.homeLink}>
            ← hyrum.info
          </Link>
        </div>
      </header>

      <main className={styles.sheet}>
        <h1 className={styles.title}>Fellowship Application</h1>
        <p className={styles.lede}>
          Hyrum Wolf’s Thiel Fellowship application draft. This is a read-only
          copy for feedback.
        </p>

        <dl className={styles.answers}>
          {questions.map(({ key, label, half, links }) => {
            const answer = savedAnswers[key];
            return (
              <div
                key={key}
                className={half ? `${styles.field} ${styles.half}` : styles.field}
              >
                <dt>{label}</dt>
                <dd>
                  {!answer.trim() ? (
                    <span className={styles.empty}>
                      {key === "materialsNote" ? "No materials attached" : "No answer"}
                    </span>
                  ) : links ? (
                    answer.split(/\r?\n/).map((line, index) => {
                      const url = line.trim();
                      return /^https?:\/\//i.test(url) ? (
                        <a key={index} href={url}>{url}</a>
                      ) : (
                        <span className={styles.linkLine} key={index}>{line}</span>
                      );
                    })
                  ) : (
                    answer
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </main>
    </div>
  );
}
