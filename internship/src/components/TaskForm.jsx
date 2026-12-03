
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const TaskForm =({ formData, setFormData, onSubmit, editing })=> {

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    return (
        <form onSubmit={onSubmit} className="space-y-4">

            <div>
                <label className="mb-2 block text-center text-sm font-medium">
                    Task Title
                </label>

                <Input
                    name="title"
                    placeholder="Enter task title"
                    value={formData.title}
                    onChange={handleChange}
                    className="task-field"
                    required
                />
            </div>

            <div>
                <label className="mb-2 block text-center text-sm font-medium">
                    Description
                </label>

                <Textarea
                    name="description"
                    placeholder="Enter description"
                    value={formData.description}
                    onChange={handleChange}
                    className="task-field min-h-20"
                />
            </div>

            <div>
                <label className="mb-2 block text-center text-sm font-medium">
                    Priority
                </label>

                <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    className="task-select"
                >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                </select>
            </div>

            <div>
                <label className="mb-2 block text-center text-sm font-medium">
                    Status
                </label>

                <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="task-select"
                >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                </select>
            </div>

            <Button type="submit" className="w-full">
                {editing ? "Update Task" : "Add Task"}
            </Button>

        </form>
    );
}

export default TaskForm;