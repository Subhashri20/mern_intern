const express=require('express')
const router=express.Router()
const upload=require('../middleware/uploadMiddleware')
const {uploadCloudinary}=require('../controllers/uploadController')

router.post('/upload',upload.single("file"),(req,res)=>{
    res.status(200).json({
        msg:"file uploaded successfully",
        file:req.file
    })
})
router.post('/uploadcloud', upload.single('file'), uploadCloudinary)
module.exports=router