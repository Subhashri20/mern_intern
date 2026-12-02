const Task=require('../models/Task')

const createTask=async(req,res,next)=>{
    try {
        const { title, description, status, priority } = req.body
        const task=Task.create({
            title,
            description,
            status,
            priority,
            user:req.user.id
        })
        res.status(201).json({msg:"task created",data:task})
        
    } catch (error) {
        next(error)
    }
}

const getTasks=async(req,res,next)=>{
    try {
        const tasks=await Task.find({user:req.user.id})
        res.status(200).json({data:tasks})
    } catch (error) {
        next(error)
    }
}

const getTaskById=async(req,res,next)=>{
    try {
        const task=await Task.findById(req.params.id,{user:req.user.id})
        if(!task){
            res.status(400).json({
                msg:"no task matching id"
            })
        }
        res.status(200).json({data:task})
    } catch (error) {
        next(error)
    }
}

const updateTask=async(req,res,next)=>{
    try {
        const task=await Task.findByIdAndUpdate(
            req.params.id,
            req.body,
            {user:req.user.id}
        )
        if (!task) {
          res.status(400).json({
            msg: 'no task matching id',
          })
        }
        res.status(200).json({msg:"Task updated successfully",data:task})
    } catch (error) {
        next(error)
    }
}

const deleteTask=async(req,res,next)=>{
    try {
        const task=await Task.findByIdAndDelete(req.params.id,{user:req.user.id})
        if (!task) {
          res.status(400).json({
            msg: 'no task matching id',
          })
        }
        res.status(200).json({msg:"Task deleted successfully",data:task})
    } catch (error) {
        next(error)
    }
}

module.exports={createTask,getTasks,getTaskById,updateTask,deleteTask}