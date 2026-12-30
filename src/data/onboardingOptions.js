export const GOAL_OPTIONS = [
  {
    value: 'Getting my first software engineering job.',
    subtitle: 'Turn fundamentals and projects into interview-ready clarity.',
    tag: 'First role',
  },
  {
    value: 'Becoming an AI engineer.',
    subtitle: 'Build grounded foundations in ML systems, data, and applied AI.',
    tag: 'AI path',
  },
  {
    value: 'Switching careers.',
    subtitle: 'Carry existing strengths forward across a targeted bridge.',
    tag: 'Pivot',
  },
  {
    value: 'Improving my existing technical skills.',
    subtitle: 'Deepen architecture, engineering craft, and technical judgment.',
    tag: 'Depth',
  },
  {
    value: 'Still figuring things out.',
    subtitle: 'Compare options calmly before committing to a single lane.',
    tag: 'Explore',
  },
];

export const STAGE_OPTIONS = [
  {
    value: 'Just getting started.',
    subtitle: 'Learning core concepts and building your first mental models.',
    level: 1,
  },
  {
    value: 'I know the fundamentals.',
    subtitle: 'Comfortable reading code and solving guided problems.',
    level: 2,
  },
  {
    value: "I've built some projects.",
    subtitle: 'Shipped small apps, coursework builds, or experiments.',
    level: 3,
  },
  {
    value: 'I can build applications independently.',
    subtitle: 'Able to scope, implement, debug, and ship end-to-end features.',
    level: 4,
  },
  {
    value: 'I already have professional experience.',
    subtitle: 'Worked on real teams, codebases, and production trade-offs.',
    level: 5,
  },
];

export const SUGGESTED_SKILLS = [
  'JavaScript',
  'React',
  'Python',
  'SQL',
  'Node.js',
  'MongoDB',
  'Express',
  'TypeScript',
  'Git',
  'HTML & CSS',
  'Java',
  'C++',
  'Docker',
  'Data Structures',
  'Machine Learning',
  'PyTorch',
];

export const PROFICIENCY_LEVELS = [
  { value: 'familiar', label: 'Familiar' },
  { value: 'working', label: 'Working' },
  { value: 'proficient', label: 'Proficient' },
  { value: 'advanced', label: 'Advanced' },
];

export const ROLE_SUGGESTIONS = {
  student: [
    'Software Engineer',
    'Full-Stack Developer',
    'Frontend Engineer',
    'Backend Engineer',
    'AI / ML Engineer',
    'Data Engineer',
    'Mobile Developer',
  ],
  professional: [
    'Senior Software Engineer',
    'AI / ML Engineer',
    'Staff / Tech Lead',
    'Backend / Platform Engineer',
    'Full-Stack Engineer',
    'Engineering Manager',
    'Product Engineer',
  ],
};

export const RHYTHM_OPTIONS = [
  { value: 'mornings', label: 'Mornings' },
  { value: 'evenings', label: 'Evenings' },
  { value: 'weekends', label: 'Weekends' },
  { value: 'flexible', label: 'Flexible' },
];

export const LEARNING_STYLE_OPTIONS = [
  {
    value: 'Practical projects.',
    subtitle: 'Learn by building small, real artifacts you can inspect and keep.',
    tag: 'Hands-on',
  },
  {
    value: 'Structured lessons.',
    subtitle: 'Clear chapters that layer one mental model cleanly atop the last.',
    tag: 'Guided',
  },
  {
    value: 'Coding challenges.',
    subtitle: 'Short deliberate reps that sharpen intuition and debugging flow.',
    tag: 'Practice',
  },
  {
    value: 'Reading and documentation.',
    subtitle: 'Deep comprehension through essays, guides, and primary specs.',
    tag: 'Reflective',
  },
  {
    value: 'A combination.',
    subtitle: 'A calm balance of concepts, applied builds, and reflective checks.',
    tag: 'Balanced',
  },
];

export const INITIAL_DRAFT = {
  currentStep: 1,
  profileType: 'student',
  name: '',
  email: '',
  studentInfo: {
    degree: '',
    graduationYear: '',
  },
  professionalInfo: {
    currentRole: '',
    yearsExperience: '',
  },
  goal: '',
  journeyStage: '',
  skills: [],
  idealFuture: {
    targetRoles: [],
    careerGoals: '',
  },
  timeAvailability: {
    mode: 'weekly',
    amount: 6,
    unit: 'hours',
    rhythm: 'evenings',
  },
  learningStyle: '',
};
