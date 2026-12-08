import {test} from 'node:test';
import assert from 'node:assert/strict';
import {youtubeSource,lessonsFrom,lessonText,normalizeCourse,courseLessons,catalog,catalogData,embedUrl,findCatalog,courseStatus} from '../web/core/learn-model.js';
test('Learn 1 accepts only supported HTTPS video/playlist origins',()=>{
 const id='JP7ITIXGpHk';for(const source of [id,'https://youtu.be/'+id,'https://www.youtube.com/watch?v='+id,'https://www.youtube.com/embed/'+id])assert.deepEqual(youtubeSource(source),{type:'video',id});
 for(const source of ['javascript:alert(1)','http://youtube.com/watch?v='+id,'https://youtube.com.evil.test/watch?v='+id,'https://youtube.com@evil.test/watch?v='+id,'https://evil.test/'+id,'https://www.youtube.com:123/watch?v='+id,'<iframe>'])assert.equal(youtubeSource(source),null);
 const pl=youtubeSource('https://www.youtube.com/playlist?list=PL123456789012');assert.equal(pl.type,'playlist');const u=new URL(embedUrl(pl,'https://nova.test'));assert.equal(u.hostname,'www.youtube.com');assert.equal(u.pathname,'/embed/videoseries');assert.equal(u.searchParams.get('list'),pl.id);assert.throws(()=>embedUrl({type:'video',id:'../../evil'},'https://nova.test'));
 assert.throws(()=>lessonsFrom('One | '+id+'\nTwo | '+id),/Duplicate/);
});
test('Learn 1 catalog and recommendation filters use real lesson definitions',()=>{
 assert.equal(catalog.length,5);assert.equal(lessonsFrom(catalog[0].lessons).length,10);for(const item of catalog){const data=catalogData(item);assert.equal(data.total,courseLessons(data).length);assert.equal(lessonText(courseLessons(data)),data.lessonLines);}
 assert.equal(findCatalog(catalog,{query:'python'})[0].id,'cs50p');assert.equal(findCatalog(catalog,{provider:'Khan Academy'}).length,1);assert.equal(findCatalog(catalog,{}, {category:'School student'})[0].id,'algebra-intro');assert.equal(findCatalog(catalog,{}, {interests:'GitHub'})[0].id,'git');assert.equal(findCatalog(catalog,{query:'not found'}).length,0);
});
test('Learn 1 lesson progress is normalized and legacy counters remain valid',()=>{
 const base=catalogData(catalog[0]);const lesson=courseLessons(base)[0];const changed=normalizeCourse({...base,completed:999,checkedLessons:lesson.key+'\n'+lesson.key+'\nunknown',resumeKey:lesson.key,resumeSeconds:55});assert.equal(changed.completed,1);assert.equal(changed.total,10);assert.equal(changed.resumeSeconds,55);assert.equal(courseStatus(changed),'In progress');const removed=normalizeCourse({...changed,lessonLines:'Next | _b6NgY_pMdw'});assert.equal(removed.completed,0);assert.equal(removed.resumeSeconds,0);
 const legacy=normalizeCourse({title:'Old',total:10,completed:7,link:'https://www.youtube.com/watch?v=JP7ITIXGpHk',lessonLines:''});assert.equal(legacy.completed,7);assert.equal(courseLessons(legacy).length,0);
});
