import { collection, s, t, n, d, b, e, r, url } from '../../core/schema.js';
export default {
    'nl.courses': collection('My Courses', { source: s('Provider'), link: url('Official course URL'), subject: s('Subject'), total: n('Total lessons', { min: 1, default: 10 }), completed: n('Completed lessons'), notes: t('Notes'), certificate: url('Certificate link') }),
    'nl.subjects': collection('Subjects & Syllabus', { university: s('University'), scheme: s('Scheme'), branch: s('Branch'), semester: n('Semester', { min: 1, max: 12, default: 1 }), code: s('Subject code'), syllabus: t('Module-wise syllabus'), source: url('Official syllabus URL'), exam: d('Exam date') }),
    'nl.papers': collection('Previous papers', { subject: r('Subject', 'nl.subjects', { required: true }), year: n('Year', { min: 1900, max: 2100, default: 2026 }), source: url('Source URL'), file: r('Paper file', 'cloud.files'), questions: t('Extracted questions (one per line)') }),
    'nl.questions': collection('Question Bank', { subject: r('Subject', 'nl.subjects', { required: true }), module: s('Module'), answer: t('Answer'), marks: n('Marks', { min: 1, max: 100, default: 5 }), occurrences: n('Past-paper occurrences', { max: 1000 }), source: url('Source'), mastered: b('Mastered') }),
    'nl.flashcards': collection('Flashcards', { deck: s('Deck'), answer: t('Answer', { required: true }), interval: n('Review interval (days)', { min: 1, default: 1 }), due: d('Next review') }),
    'nl.assignments': collection('Assignments', { subject: r('Subject', 'nl.subjects'), due: d('Deadline'), description: t('Requirements'), file: r('Attachment', 'cloud.files'), done: b('Completed') }),
    'nl.roadmaps': collection('Learning Roadmaps', { steps: t('Learning steps (one per line)'), completed: n('Steps completed'), goal: r('Life OS goal', 'lo.goals') }),
    'nl.resources': collection('Resource Library', { link: url('Source URL'), file: r('Attachment', 'cloud.files'), type: e('Resource type', ['Video', 'Document', 'Website', 'Book'], { default: 'Website' }), subject: r('Subject', 'nl.subjects'), notes: t('Notes') }),
    'nl.results': collection('Practice history', { subject: r('Subject', 'nl.subjects'), date: d('Date', { required: true }), correct: n('Correct answers'), total: n('Total answers', { min: 1, default: 1 }) }),
};
