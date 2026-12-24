import { db } from "@/db";
import { jobs, jobSkills, users } from "@/db/schema";
import { eq, count } from "drizzle-orm";
import { hashPassword } from "./auth";
import { extractJobFieldsFromDescription } from "./matcher";

type SeedJob = {
  title: string;
  company: string;
  location: string;
  experienceLevel: string;
  category: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  educationRequirement: string;
};

const SAMPLE_JOBS: SeedJob[] = [
  {
    title: "Frontend Developer",
    company: "NovaTech Solutions",
    location: "Bengaluru, India",
    experienceLevel: "Entry",
    category: "Software Engineering",
    educationRequirement: "Bachelor's degree in Computer Science or related field",
    requiredSkills: ["JavaScript", "React", "HTML", "CSS", "Git"],
    preferredSkills: ["TypeScript", "Tailwind CSS", "Next.js", "REST API"],
    description: `We are looking for a Frontend Developer to build responsive web interfaces.

Responsibilities:
- Build reusable UI components using React
- Collaborate with designers and backend engineers
- Integrate REST APIs
- Write clean, maintainable code
- Participate in code reviews

Required Skills:
- JavaScript, React, HTML, CSS
- Git version control
- Understanding of responsive design

Preferred Skills:
- TypeScript, Tailwind CSS, Next.js
- Familiarity with REST APIs and testing

Education:
Bachelor's degree in Computer Science, IT, or equivalent practical experience.`,
  },
  {
    title: "Backend Developer (Node.js)",
    company: "CloudCart",
    location: "Remote",
    experienceLevel: "Mid",
    category: "Software Engineering",
    educationRequirement: "Bachelor's degree in Computer Science or equivalent",
    requiredSkills: ["Node.js", "Express.js", "SQL", "PostgreSQL", "REST API", "Git"],
    preferredSkills: ["Docker", "AWS", "Redis", "TypeScript", "CI/CD"],
    description: `CloudCart is hiring a Backend Developer to design and build scalable APIs.

Responsibilities:
- Design and develop RESTful APIs using Node.js and Express
- Work with PostgreSQL databases and write efficient queries
- Implement authentication and authorization
- Optimize application performance
- Write unit and integration tests

Required Skills:
- Node.js, Express.js
- SQL and PostgreSQL
- REST API design
- Git

Preferred Skills:
- Docker, AWS, Redis
- TypeScript
- CI/CD pipelines

Education:
Bachelor's degree in Computer Science or related field.`,
  },
  {
    title: "Full Stack Developer",
    company: "Orbit Labs",
    location: "Hyderabad, India",
    experienceLevel: "Mid",
    category: "Software Engineering",
    educationRequirement: "Bachelor's degree in Engineering or Computer Science",
    requiredSkills: ["React", "Node.js", "JavaScript", "SQL", "Git", "REST API"],
    preferredSkills: ["TypeScript", "Next.js", "Docker", "AWS", "MongoDB"],
    description: `Join Orbit Labs as a Full Stack Developer working on SaaS products.

Responsibilities:
- Develop frontend features with React
- Build backend services with Node.js
- Design database schemas and APIs
- Deploy and monitor applications
- Collaborate in an agile team

Required Skills:
- React, Node.js, JavaScript
- SQL databases
- REST API development
- Git

Preferred Skills:
- TypeScript, Next.js
- Docker, AWS
- MongoDB

Education:
B.Tech/B.E. in Computer Science or equivalent.`,
  },
  {
    title: "Python Developer",
    company: "DataForge",
    location: "Pune, India",
    experienceLevel: "Mid",
    category: "Software Engineering",
    educationRequirement: "Bachelor's degree in Computer Science or related field",
    requiredSkills: ["Python", "Flask", "SQL", "Git", "REST API"],
    preferredSkills: ["Django", "Docker", "AWS", "PostgreSQL", "CI/CD"],
    description: `DataForge is seeking a Python Developer to build backend services and data pipelines.

Responsibilities:
- Develop backend applications using Python and Flask
- Build and consume REST APIs
- Work with SQL databases
- Write clean, tested code
- Collaborate with data and product teams

Required Skills:
- Python, Flask
- SQL
- REST API development
- Git

Preferred Skills:
- Django, PostgreSQL
- Docker, AWS
- CI/CD

Education:
Bachelor's degree in Computer Science or related field.`,
  },
  {
    title: "Data Analyst",
    company: "InsightWorks",
    location: "Mumbai, India",
    experienceLevel: "Entry",
    category: "Data",
    educationRequirement: "Bachelor's degree in Statistics, Mathematics, Computer Science, or related field",
    requiredSkills: ["SQL", "Excel", "Python", "Data Analysis", "Data Visualization"],
    preferredSkills: ["Power BI", "Tableau", "Pandas", "Statistics"],
    description: `InsightWorks is hiring a Data Analyst to turn data into actionable insights.

Responsibilities:
- Analyze datasets to identify trends and insights
- Build dashboards and reports
- Write SQL queries for data extraction
- Present findings to stakeholders
- Collaborate with business teams

Required Skills:
- SQL, Excel
- Python for data analysis
- Data visualization
- Analytical thinking

Preferred Skills:
- Power BI or Tableau
- Pandas, Statistics

Education:
Bachelor's degree in Statistics, Mathematics, CS, or related field.`,
  },
  {
    title: "Machine Learning Engineer",
    company: "Aether AI",
    location: "Bengaluru, India",
    experienceLevel: "Mid",
    category: "Data",
    educationRequirement: "Bachelor's or Master's degree in Computer Science, AI, or related field",
    requiredSkills: ["Python", "Machine Learning", "Scikit-learn", "SQL", "Pandas", "NumPy"],
    preferredSkills: ["PyTorch", "TensorFlow", "Deep Learning", "MLOps", "Docker", "AWS"],
    description: `Aether AI is looking for a Machine Learning Engineer to build and deploy ML models.

Responsibilities:
- Build and evaluate machine learning models
- Perform feature engineering and data preprocessing
- Deploy models to production
- Collaborate with software engineers and product teams
- Monitor model performance

Required Skills:
- Python, Machine Learning
- Scikit-learn, Pandas, NumPy
- SQL

Preferred Skills:
- PyTorch or TensorFlow
- Deep Learning, MLOps
- Docker, AWS

Education:
Bachelor's or Master's degree in CS, AI, Data Science, or related field.`,
  },
  {
    title: "DevOps Engineer",
    company: "ShipFast",
    location: "Remote",
    experienceLevel: "Mid",
    category: "DevOps",
    educationRequirement: "Bachelor's degree in Computer Science or equivalent experience",
    requiredSkills: ["Linux", "Docker", "CI/CD", "AWS", "Git"],
    preferredSkills: ["Kubernetes", "Terraform", "Jenkins", "Python", "Nginx"],
    description: `ShipFast is hiring a DevOps Engineer to improve infrastructure and delivery pipelines.

Responsibilities:
- Manage cloud infrastructure on AWS
- Build and maintain CI/CD pipelines
- Containerize applications with Docker
- Monitor system reliability and performance
- Automate operational tasks

Required Skills:
- Linux, Docker
- CI/CD
- AWS
- Git

Preferred Skills:
- Kubernetes, Terraform
- Jenkins, Nginx
- Python scripting

Education:
Bachelor's degree in CS or equivalent practical experience.`,
  },
  {
    title: "Java Backend Developer",
    company: "FinEdge Systems",
    location: "Chennai, India",
    experienceLevel: "Mid",
    category: "Software Engineering",
    educationRequirement: "Bachelor's degree in Computer Science or Engineering",
    requiredSkills: ["Java", "Spring Boot", "SQL", "REST API", "Git"],
    preferredSkills: ["Microservices", "Docker", "AWS", "PostgreSQL", "CI/CD"],
    description: `FinEdge Systems is seeking a Java Backend Developer for financial platform services.

Responsibilities:
- Develop backend services using Java and Spring Boot
- Design REST APIs and integrate with databases
- Write unit tests and participate in code reviews
- Ensure security and performance of services

Required Skills:
- Java, Spring Boot
- SQL, REST APIs
- Git

Preferred Skills:
- Microservices architecture
- Docker, AWS
- PostgreSQL

Education:
B.E./B.Tech in Computer Science or related field.`,
  },
  {
    title: "UI/UX Designer",
    company: "PixelBloom",
    location: "Remote",
    experienceLevel: "Entry",
    category: "Design",
    educationRequirement: "Degree or diploma in Design or related field (or equivalent portfolio)",
    requiredSkills: ["Figma", "Communication", "Creativity"],
    preferredSkills: ["HTML", "CSS", "React"],
    description: `PixelBloom is looking for a UI/UX Designer to craft beautiful user experiences.

Responsibilities:
- Design user interfaces and user flows in Figma
- Conduct user research and usability testing
- Collaborate with developers to ship designs
- Maintain design systems

Required Skills:
- Figma
- Strong visual design and communication skills
- User-centered design thinking

Preferred Skills:
- Basic HTML/CSS knowledge
- Familiarity with React components

Education:
Design degree/diploma or equivalent portfolio.`,
  },
  {
    title: "Cloud Engineer",
    company: "Nimbus Corp",
    location: "Delhi NCR, India",
    experienceLevel: "Senior",
    category: "DevOps",
    educationRequirement: "Bachelor's degree in Computer Science or related field",
    requiredSkills: ["AWS", "Linux", "Docker", "Kubernetes", "CI/CD", "Terraform"],
    preferredSkills: ["Python", "Nginx", "GitHub Actions", "Microservices"],
    description: `Nimbus Corp is hiring a Senior Cloud Engineer to lead cloud infrastructure initiatives.

Responsibilities:
- Architect and manage AWS infrastructure
- Implement Kubernetes clusters and container orchestration
- Automate infrastructure with Terraform
- Define CI/CD standards and practices
- Mentor junior engineers

Required Skills:
- AWS, Linux
- Docker, Kubernetes
- CI/CD, Terraform

Preferred Skills:
- Python scripting
- GitHub Actions
- Microservices

Education:
Bachelor's degree in Computer Science or related field.`,
  },
];

export async function ensureSeedData() {
  // Seed admin user
  const adminEmail = "admin@resumeai.com";
  const [existingAdmin] = await db.select().from(users).where(eq(users.email, adminEmail)).limit(1);
  if (!existingAdmin) {
    const passwordHash = await hashPassword("Admin@123");
    await db.insert(users).values({
      name: "Admin User",
      email: adminEmail,
      passwordHash,
      role: "admin",
      headline: "Platform Administrator",
    });
  }

  // Seed sample jobs
  const [jobCount] = await db.select({ value: count() }).from(jobs);
  if (Number(jobCount?.value || 0) > 0) return { seeded: false };

  for (const job of SAMPLE_JOBS) {
    const extracted = extractJobFieldsFromDescription(job.description);
    const mergedRequired = [...new Set([...job.requiredSkills, ...extracted.requiredSkills])];
    const mergedPreferred = [...new Set([...job.preferredSkills, ...extracted.preferredSkills])];
    const [inserted] = await db.insert(jobs).values({
      title: job.title,
      company: job.company,
      location: job.location,
      experienceLevel: job.experienceLevel,
      description: job.description,
      requiredSkills: mergedRequired,
      preferredSkills: mergedPreferred,
      responsibilities: extracted.responsibilities,
      keywords: [...new Set([...mergedRequired, ...mergedPreferred, ...extracted.keywords])],
      educationRequirement: job.educationRequirement,
      category: job.category,
      source: "sample",
      isSample: true,
    }).returning({ id: jobs.id });

    if (inserted) {
      const skillRows = [
        ...mergedRequired.map((skill) => ({ jobId: inserted.id, skill, type: "required" as const })),
        ...mergedPreferred.map((skill) => ({ jobId: inserted.id, skill, type: "preferred" as const })),
      ];
      if (skillRows.length > 0) {
        await db.insert(jobSkills).values(skillRows);
      }
    }
  }

  return { seeded: true };
}
