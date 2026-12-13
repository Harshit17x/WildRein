import {preview} from 'vite'
export default async function serve(){
 const server=await preview({base:'/preview/wildrein/',preview:{host:'127.0.0.1',port:Number(process.env.TEST_PORT||45127),strictPort:true}})
 return ()=>server.close()
}

