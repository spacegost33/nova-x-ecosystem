import {learningHub,courseExplorer,myLearning,classroom} from './classroom.js';
import {examCenter,practiceCenter,assignmentsPage,learningPaths} from './academics.js';
import {page} from '../../core/ui.js';
import {recordList} from '../../core/records.js';
export default {id:'learn',code:'NL',name:'NOVA Learn',color:'#f97316',description:'Learning and exam intelligence',hiddenSections:['flash','mock'],sections:[['hub','Learning Hub',learningHub],['explorer','Course Explorer',courseExplorer],['courses','My Learning',myLearning],['classroom','NOVA Classroom',classroom],['exams','Exam Center',examCenter],['practice','Practice Center',practiceCenter],['assign','Assignments',assignmentsPage],['roadmaps','Learning Paths',learningPaths],['resources','Resource Library',c=>page('Resources','Your source links and documents.',recordList(c,'nl.resources'))],['flash','Practice Center',c=>practiceCenter(c,'Flashcards')],['mock','Practice Center',c=>practiceCenter(c,'Written')]]};
