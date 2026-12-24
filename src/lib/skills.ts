/**
 * Skill taxonomy with canonical names and synonyms.
 * Used for extraction, normalization, and matching.
 */

export type SkillDef = {
  canonical: string;
  category: "technical" | "soft" | "tool" | "language";
  synonyms: string[];
};

const RAW_SKILLS: SkillDef[] = [
  // Programming Languages
  { canonical: "JavaScript", category: "technical", synonyms: ["js", "javascript", "ecmascript", "es6", "es2015"] },
  { canonical: "TypeScript", category: "technical", synonyms: ["ts", "typescript"] },
  { canonical: "Python", category: "technical", synonyms: ["python", "python3", "py"] },
  { canonical: "Java", category: "technical", synonyms: ["java", "core java"] },
  { canonical: "C++", category: "technical", synonyms: ["c++", "cpp", "cplusplus"] },
  { canonical: "C#", category: "technical", synonyms: ["c#", "csharp", "c sharp", ".net c#"] },
  { canonical: "C", category: "technical", synonyms: ["c language"] },
  { canonical: "Go", category: "technical", synonyms: ["golang", "go lang"] },
  { canonical: "Rust", category: "technical", synonyms: ["rust"] },
  { canonical: "Ruby", category: "technical", synonyms: ["ruby"] },
  { canonical: "PHP", category: "technical", synonyms: ["php"] },
  { canonical: "Swift", category: "technical", synonyms: ["swift"] },
  { canonical: "Kotlin", category: "technical", synonyms: ["kotlin"] },
  { canonical: "Scala", category: "technical", synonyms: ["scala"] },
  { canonical: "R", category: "technical", synonyms: ["r programming", "r language"] },
  { canonical: "SQL", category: "technical", synonyms: ["sql", "structured query language"] },
  { canonical: "HTML", category: "technical", synonyms: ["html", "html5"] },
  { canonical: "CSS", category: "technical", synonyms: ["css", "css3"] },
  { canonical: "Bash", category: "technical", synonyms: ["bash", "shell scripting", "shell script"] },

  // Frontend
  { canonical: "React", category: "technical", synonyms: ["react", "reactjs", "react.js", "react js"] },
  { canonical: "Next.js", category: "technical", synonyms: ["next.js", "nextjs", "next js"] },
  { canonical: "Vue.js", category: "technical", synonyms: ["vue", "vue.js", "vuejs", "vue js"] },
  { canonical: "Angular", category: "technical", synonyms: ["angular", "angularjs", "angular.js"] },
  { canonical: "Svelte", category: "technical", synonyms: ["svelte", "sveltekit"] },
  { canonical: "Tailwind CSS", category: "technical", synonyms: ["tailwind", "tailwindcss", "tailwind css"] },
  { canonical: "Bootstrap", category: "technical", synonyms: ["bootstrap"] },
  { canonical: "Redux", category: "technical", synonyms: ["redux", "redux toolkit"] },
  { canonical: "jQuery", category: "technical", synonyms: ["jquery"] },
  { canonical: "Webpack", category: "technical", synonyms: ["webpack"] },
  { canonical: "Vite", category: "technical", synonyms: ["vite"] },

  // Backend
  { canonical: "Node.js", category: "technical", synonyms: ["node", "node.js", "nodejs", "node js"] },
  { canonical: "Express.js", category: "technical", synonyms: ["express", "express.js", "expressjs"] },
  { canonical: "Django", category: "technical", synonyms: ["django"] },
  { canonical: "Flask", category: "technical", synonyms: ["flask"] },
  { canonical: "FastAPI", category: "technical", synonyms: ["fastapi", "fast api"] },
  { canonical: "Spring Boot", category: "technical", synonyms: ["spring boot", "springboot", "spring"] },
  { canonical: "ASP.NET", category: "technical", synonyms: ["asp.net", "aspnet", ".net", "dotnet"] },
  { canonical: "Laravel", category: "technical", synonyms: ["laravel"] },
  { canonical: "Ruby on Rails", category: "technical", synonyms: ["ruby on rails", "rails", "ror"] },
  { canonical: "GraphQL", category: "technical", synonyms: ["graphql", "graph ql"] },
  { canonical: "REST API", category: "technical", synonyms: ["rest", "restful", "rest api", "restful api", "rest apis"] },
  { canonical: "gRPC", category: "technical", synonyms: ["grpc"] },
  { canonical: "Microservices", category: "technical", synonyms: ["microservices", "microservice architecture"] },

  // Databases
  { canonical: "PostgreSQL", category: "technical", synonyms: ["postgresql", "postgres", "psql"] },
  { canonical: "MySQL", category: "technical", synonyms: ["mysql"] },
  { canonical: "MongoDB", category: "technical", synonyms: ["mongodb", "mongo"] },
  { canonical: "Redis", category: "technical", synonyms: ["redis"] },
  { canonical: "SQLite", category: "technical", synonyms: ["sqlite"] },
  { canonical: "Oracle", category: "technical", synonyms: ["oracle", "oracle db"] },
  { canonical: "SQL Server", category: "technical", synonyms: ["sql server", "mssql", "ms sql"] },
  { canonical: "DynamoDB", category: "technical", synonyms: ["dynamodb", "dynamo db"] },
  { canonical: "Elasticsearch", category: "technical", synonyms: ["elasticsearch", "elastic search"] },
  { canonical: "Firebase", category: "technical", synonyms: ["firebase", "firestore"] },

  // Cloud & DevOps
  { canonical: "AWS", category: "tool", synonyms: ["aws", "amazon web services"] },
  { canonical: "Azure", category: "tool", synonyms: ["azure", "microsoft azure"] },
  { canonical: "GCP", category: "tool", synonyms: ["gcp", "google cloud", "google cloud platform"] },
  { canonical: "Docker", category: "tool", synonyms: ["docker", "containerization", "containers"] },
  { canonical: "Kubernetes", category: "tool", synonyms: ["kubernetes", "k8s"] },
  { canonical: "Terraform", category: "tool", synonyms: ["terraform"] },
  { canonical: "Jenkins", category: "tool", synonyms: ["jenkins"] },
  { canonical: "CI/CD", category: "tool", synonyms: ["ci/cd", "cicd", "ci cd", "continuous integration", "continuous deployment"] },
  { canonical: "GitHub Actions", category: "tool", synonyms: ["github actions"] },
  { canonical: "Linux", category: "tool", synonyms: ["linux", "unix"] },
  { canonical: "Nginx", category: "tool", synonyms: ["nginx"] },

  // Data / ML
  { canonical: "Machine Learning", category: "technical", synonyms: ["machine learning", "ml"] },
  { canonical: "Deep Learning", category: "technical", synonyms: ["deep learning", "dl"] },
  { canonical: "NLP", category: "technical", synonyms: ["nlp", "natural language processing"] },
  { canonical: "Computer Vision", category: "technical", synonyms: ["computer vision", "cv"] },
  { canonical: "TensorFlow", category: "technical", synonyms: ["tensorflow", "tf"] },
  { canonical: "PyTorch", category: "technical", synonyms: ["pytorch", "torch"] },
  { canonical: "Scikit-learn", category: "technical", synonyms: ["scikit-learn", "sklearn", "scikit learn"] },
  { canonical: "Pandas", category: "technical", synonyms: ["pandas"] },
  { canonical: "NumPy", category: "technical", synonyms: ["numpy"] },
  { canonical: "Data Analysis", category: "technical", synonyms: ["data analysis", "data analytics"] },
  { canonical: "Data Visualization", category: "technical", synonyms: ["data visualization", "data viz"] },
  { canonical: "Power BI", category: "tool", synonyms: ["power bi", "powerbi"] },
  { canonical: "Tableau", category: "tool", synonyms: ["tableau"] },
  { canonical: "Excel", category: "tool", synonyms: ["excel", "microsoft excel", "ms excel"] },
  { canonical: "Spark", category: "technical", synonyms: ["spark", "apache spark", "pyspark"] },
  { canonical: "Hadoop", category: "technical", synonyms: ["hadoop"] },
  { canonical: "MLOps", category: "technical", synonyms: ["mlops", "ml ops"] },
  { canonical: "Statistics", category: "technical", synonyms: ["statistics", "statistical analysis"] },

  // Tools / Practices
  { canonical: "Git", category: "tool", synonyms: ["git", "version control"] },
  { canonical: "GitHub", category: "tool", synonyms: ["github"] },
  { canonical: "GitLab", category: "tool", synonyms: ["gitlab"] },
  { canonical: "Jira", category: "tool", synonyms: ["jira"] },
  { canonical: "Agile", category: "technical", synonyms: ["agile", "agile methodology"] },
  { canonical: "Scrum", category: "technical", synonyms: ["scrum"] },
  { canonical: "Testing", category: "technical", synonyms: ["testing", "unit testing", "integration testing", "test automation"] },
  { canonical: "Jest", category: "tool", synonyms: ["jest"] },
  { canonical: "Pytest", category: "tool", synonyms: ["pytest"] },
  { canonical: "Selenium", category: "tool", synonyms: ["selenium"] },
  { canonical: "Figma", category: "tool", synonyms: ["figma"] },
  { canonical: "Postman", category: "tool", synonyms: ["postman"] },

  // Mobile
  { canonical: "React Native", category: "technical", synonyms: ["react native", "react-native"] },
  { canonical: "Flutter", category: "technical", synonyms: ["flutter"] },
  { canonical: "Android", category: "technical", synonyms: ["android", "android development"] },
  { canonical: "iOS", category: "technical", synonyms: ["ios", "ios development"] },

  // Security / Other
  { canonical: "Cybersecurity", category: "technical", synonyms: ["cybersecurity", "cyber security", "information security"] },
  { canonical: "OAuth", category: "technical", synonyms: ["oauth", "oauth2"] },
  { canonical: "JWT", category: "technical", synonyms: ["jwt", "json web token"] },

  // Soft skills
  { canonical: "Communication", category: "soft", synonyms: ["communication", "communication skills", "verbal communication", "written communication"] },
  { canonical: "Leadership", category: "soft", synonyms: ["leadership", "team leadership", "leading teams"] },
  { canonical: "Teamwork", category: "soft", synonyms: ["teamwork", "team work", "team collaboration", "collaboration"] },
  { canonical: "Problem Solving", category: "soft", synonyms: ["problem solving", "problem-solving", "analytical thinking"] },
  { canonical: "Time Management", category: "soft", synonyms: ["time management"] },
  { canonical: "Critical Thinking", category: "soft", synonyms: ["critical thinking"] },
  { canonical: "Adaptability", category: "soft", synonyms: ["adaptability", "flexible", "flexibility"] },
  { canonical: "Creativity", category: "soft", synonyms: ["creativity", "creative thinking"] },
  { canonical: "Project Management", category: "soft", synonyms: ["project management"] },
  { canonical: "Mentoring", category: "soft", synonyms: ["mentoring", "mentorship", "coaching"] },
  { canonical: "Presentation", category: "soft", synonyms: ["presentation", "presentation skills", "public speaking"] },
  { canonical: "Attention to Detail", category: "soft", synonyms: ["attention to detail", "detail-oriented", "detail oriented"] },
];

const synonymToCanonical = new Map<string, string>();
const canonicalMeta = new Map<string, SkillDef>();

for (const def of RAW_SKILLS) {
  canonicalMeta.set(def.canonical.toLowerCase(), def);
  synonymToCanonical.set(def.canonical.toLowerCase(), def.canonical);
  for (const syn of def.synonyms) {
    synonymToCanonical.set(syn.toLowerCase(), def.canonical);
  }
}

export function normalizeSkill(input: string): string {
  const key = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (!key) return "";
  return synonymToCanonical.get(key) || titleCaseSkill(input.trim());
}

function titleCaseSkill(s: string): string {
  // Preserve common casing
  if (s.length <= 3 && s === s.toUpperCase()) return s.toUpperCase();
  return s
    .split(/\s+/)
    .map((w) => (w.length <= 3 && /^[a-z]+$/i.test(w) && w.toLowerCase() !== "and" ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(" ");
}

export function getSkillCategory(skill: string): "technical" | "soft" | "tool" | "language" {
  const meta = canonicalMeta.get(skill.toLowerCase());
  return meta?.category ?? "technical";
}

export function isKnownSkill(input: string): boolean {
  return synonymToCanonical.has(input.trim().toLowerCase());
}

export function getAllKnownSkillNames(): string[] {
  return RAW_SKILLS.map((s) => s.canonical);
}

export function extractSkillsFromText(text: string): { technical: string[]; soft: string[]; all: string[] } {
  const lower = " " + text.toLowerCase() + " ";
  const found = new Set<string>();

  // Match known skills
  for (const def of RAW_SKILLS) {
    for (const syn of [def.canonical, ...def.synonyms]) {
      const s = syn.toLowerCase();
      // Build a safe pattern: word boundary-ish for alphanumerics, looser for symbols like C++, C#, .NET
      const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      let pattern: RegExp;
      if (/^[a-z0-9\s]+$/.test(s)) {
        pattern = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, "i");
      } else {
        // symbols like c++, c#, node.js
        pattern = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, "i");
      }
      if (pattern.test(lower)) {
        found.add(def.canonical);
        break;
      }
    }
  }

  // Also pick up explicit comma/bullet separated skills from "Skills" sections
  const skillSectionMatch = text.match(/(?:technical skills|skills|technologies|tech stack|tools)[:\s]*([^\n]+(?:\n[^\n#]{0,120})*)/i);
  if (skillSectionMatch) {
    const chunk = skillSectionMatch[1].slice(0, 800);
    const tokens = chunk.split(/[,|•·\u2022\/]|\s{2,}/).map((t) => t.trim()).filter((t) => t.length >= 2 && t.length <= 40);
    for (const tok of tokens) {
      const cleaned = tok.replace(/^[-–—:]+/, "").trim();
      if (!cleaned) continue;
      // skip if it looks like a sentence
      if (cleaned.split(/\s+/).length > 5) continue;
      const norm = normalizeSkill(cleaned);
      if (isKnownSkill(cleaned) || isKnownSkill(norm)) {
        found.add(normalizeSkill(cleaned));
      } else if (/^[A-Z][A-Za-z0-9+#.\s-]{1,30}$/.test(cleaned) && !/^(and|or|the|with|using|including|such as)$/i.test(cleaned)) {
        // Heuristic: looks like a skill name
        const lowerCleaned = cleaned.toLowerCase();
        const commonWords = ["experience", "years", "knowledge", "ability", "strong", "good", "excellent", "proficient", "familiar", "working", "understanding", "development", "environment", "team", "project", "projects"];
        if (!commonWords.some((w) => lowerCleaned === w)) {
          // Only add if it appears multiple times or is short (likely a tech name)
          if (cleaned.split(/\s+/).length <= 3) {
            found.add(norm);
          }
        }
      }
    }
  }

  const all = [...found].sort();
  const technical = all.filter((s) => getSkillCategory(s) !== "soft");
  const soft = all.filter((s) => getSkillCategory(s) === "soft");
  return { technical, soft, all };
}

export function skillsMatch(a: string, b: string): boolean {
  return normalizeSkill(a).toLowerCase() === normalizeSkill(b).toLowerCase();
}

export function findSkillMatch(skill: string, candidates: string[]): string | null {
  const norm = normalizeSkill(skill).toLowerCase();
  for (const c of candidates) {
    if (normalizeSkill(c).toLowerCase() === norm) return c;
  }
  // Partial/related match heuristics
  const related: Record<string, string[]> = {
    "javascript": ["typescript", "react", "node.js", "next.js", "vue.js", "angular"],
    "typescript": ["javascript"],
    "react": ["react native", "next.js"],
    "node.js": ["express.js", "javascript"],
    "python": ["django", "flask", "fastapi", "pandas", "numpy"],
    "machine learning": ["deep learning", "scikit-learn", "tensorflow", "pytorch", "mlops"],
    "deep learning": ["machine learning", "tensorflow", "pytorch"],
    "aws": ["cloud", "gcp", "azure"],
    "docker": ["kubernetes", "ci/cd", "containerization"],
    "kubernetes": ["docker", "devops"],
    "sql": ["postgresql", "mysql", "sqlite"],
    "postgresql": ["sql"],
    "mysql": ["sql"],
  };
  const rels = related[norm] || [];
  for (const c of candidates) {
    const cn = normalizeSkill(c).toLowerCase();
    if (rels.includes(cn)) return c;
  }
  return null;
}
