const express=require('express')
const router=express.Router()
const {createTask,getTasks,getTaskById,updateTask,deleteTask}=require('../controllers/taskController')
const {protect}=require('../middleware/authMiddleware')

router.post('/create',protect,createTask)
router.get('/getTask', protect, getTasks)
router.get('/getTask/:id', protect, getTaskById)
router.put('/update/:id', protect, updateTask)
router.delete('/delete/:id', protect, deleteTask)

module.exports=router