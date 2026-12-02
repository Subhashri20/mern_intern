const multer=require('multer')

const storage = multer.memoryStorage();//for cloud

//for local
// const storage=multer.diskStorage({
//     destination:(req,file,cb)=>{
//         cb(null,"uploads/")
//     },
//     filename:(req,file,cb)=>{
//         cb(null,Date.now()+"-"+file.originalname)
//     }
// })
//initialize multer
const upload=multer({
    storage:storage,
    limits:{
        fileSize:1024*1024*2
    }
})
module.exports=upload