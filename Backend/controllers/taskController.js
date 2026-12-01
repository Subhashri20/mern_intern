
const Task = require('../models/Task');

const createTask = async (req, res, next) => {
    try {
        const { title, description, status, priority } = req.body;

        const task = await Task.create({
            title,
            description,
            status,
            priority
        });

        res.status(201).json({
            msg: "Task created successfully",
            data: task
        });
    }
    catch (error) {
        next(error);
    }
};

const getTasks = async (req, res, next) => {
    try {
        const tasks = await Task.find();

        res.status(200).json({
            data: tasks
        });
    } catch (error) {
        next(error);
    }
};

const getTaskById = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                msg: "Task not found"
            });
        }

        res.status(200).json({
            msg: "Task fetched successfully",
            data: task
        });

    } catch (error) {
        next(error);
    }
};

const updateTask = async (req, res, next) => {
    try {
        const task = await Task.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!task) {
            return res.status(404).json({
                msg: "Task not found"
            });
        }

        res.status(200).json({
            msg: "Task updated successfully",
            data: task
        });
    }
    catch (error) {
        next(error);
    }
};

const deleteTask = async (req, res, next) => {
    try {
        const task = await Task.findByIdAndDelete(req.params.id);

        if (!task) {
            return res.status(404).json({
                msg: "Task not found"
            });
        }

        res.status(200).json({
            msg: "Task deleted successfully",
            data: task
        });
    }
    catch (error) {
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
