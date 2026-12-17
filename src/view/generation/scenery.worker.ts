import {selectCourse} from '../../race/course.ts'
import {transfers} from './buffers.ts'
import {trails,vegetation} from './valley.ts'
import {courseData} from './course.ts'

self.onmessage=({data:id}:MessageEvent<number>)=>{
 if(id>=0)selectCourse(id)
 const data=id===-2?trails():id===-1?vegetation():courseData()
 self.postMessage(data,{transfer:[...transfers(data)]})
}
