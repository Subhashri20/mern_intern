const express =require('express');
const router=express.Router();
const {askAI}=require('../controllers/aiController') 
const ailimiter=require('../middleware/ratelimiter')

router.post('/ask',ailimiter,askAI)
module.exports=router  
