
const Task = require('../models/Task');

// Create Task
const createTask = async (req, res, next) => {
    try {
        const { title, description, status, priority } = req.body;

        const task = await Task.create({
            title,
            description,
            status,
            priority,
            user: req.user.id
        });

        res.status(201).json({
            msg: "Task created successfully",
            data: task
        });

    } catch (error) {
        next(error);
    }
};

// Get All Tasks
const getTasks = async (req, res, next) => {
    try {
        const tasks = await Task.find({
            user: req.user.id
        });

        res.status(200).json({
            success: true,
            data: tasks
        });

    } catch (error) {
        next(error);
    }
};

// Get Single Task
const getTaskById = async (req, res, next) => {
    try {
        const task = await Task.findOne({
            _id: req.params.id,
            user: req.user.id
        });

        if (!task) {
            return res.status(404).json({
                msg: "No task matching id"
            });
        }

        res.status(200).json({
            data: task
        });

    } catch (error) {
        next(error);
    }
};

// Update Task
const updateTask = async (req, res, next) => {
    try {
        const task = await Task.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                msg: "No task matching id"
            });
        }

        res.status(200).json({
            msg: "Task updated successfully",
            data: task
        });

    } catch (error) {
        next(error);
    }
};

// Delete Task
const deleteTask = async (req, res, next) => {
    try {
        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!task) {
            return res.status(404).json({
                msg: "No task matching id"
            });
        }

        res.status(200).json({
            msg: "Task deleted successfully",
            data: task
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask
};
