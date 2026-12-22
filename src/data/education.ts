import type { EducationEntry } from '@/types';

/** No dates on the schools: the site states no graduation date. */
export const EDUCATION: EducationEntry[] = [
  {
    id: 'duke',
    institution: 'Duke University',
    location: 'Durham, NC',
    program: 'B.S. Mathematics and Computer Science · GPA 4.0',
    coursework: [
      'Linear Algebra (Math 221)',
      'Advanced Multivariable Calculus (Math 222)',
      'Probability (Math 230)',
      'Combinatorics (Math 371)',
      'High-Dimensional Data Analysis (Math 465)',
      'Data Structures and Algorithms (CS 201)',
      'Operating Systems (CS 210)',
    ],
  },
  {
    id: 'tjhsst',
    institution: 'Thomas Jefferson High School for Science and Technology',
    location: 'Alexandria, VA',
    program: 'GPA 4.576 weighted',
    coursework: [
      'Multivariable Calculus',
      'Linear Algebra',
      'Artificial Intelligence I & II',
      'Machine Learning I & II',
      'Computer Systems Lab',
    ],
  },
  {
    id: 'yc-startup-school',
    institution: 'Y Combinator Startup School',
    location: 'San Francisco, CA',
    program: 'Selected attendee',
    period: 'July 2026',
  },
];
