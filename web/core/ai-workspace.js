export const aiModes = Object.freeze({General:'Answer clearly and accurately.',Coding:'Help with software development. Explain assumptions and distinguish untested code.',Study:'Teach step by step and help the learner practice.',Writing:'Help draft and revise text, preserving user intent.',Research:'Help analyze information provided by the user. You have no browsing tools; never invent sources.'});
export function conversationMessages(value, max=40){
 const list=typeof value==='string'?JSON.parse(value):value;
 if(!Array.isArray(list)||list.length>max)throw Error('Invalid conversation length');
 return list.map(m=>{if(!m||!['user','assistant'].includes(m.role)||typeof m.content!=='string'||!m.content.trim()||m.content.length>8000)throw Error('Invalid conversation message');return {role:m.role,content:m.content};});
}
export function conversationJSON(messages){
 const list=conversationMessages(messages.slice(-40));
 while(JSON.stringify(list).length>200000)list.shift();
 return JSON.stringify(list);
}
