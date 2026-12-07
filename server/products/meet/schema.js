import { collection, s, t, dt } from '../../core/schema.js';
export default { 'nm.schedule': collection('Scheduled meetings', { start: dt('Starts', { required: true }), guest: s('Guest account email'), agenda: t('Agenda'), notes: t('Meeting notes') }) };
