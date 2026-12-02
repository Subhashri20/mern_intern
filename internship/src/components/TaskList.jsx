import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const TaskList =({ tasks, onEdit, onDelete })=> {

    return (
        <div className="space-y-4">

            {tasks.length === 0 && (
                <p className="text-center text-gray-500">
                    No tasks found.
                </p>
            )}

            {tasks.map((task) => (

                <Card key={task._id}>
                    <CardContent className="p-4">

                        <div className="flex justify-between items-start gap-4">

                            <div className="space-y-2">

                                <h3 className="text-lg font-semibold">
                                    {task.title}
                                </h3>

                                <p className="text-sm text-gray-500">
                                    {task.description}
                                </p>

                                <div className="flex gap-2 text-sm">
                                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                        {task.priority}
                                    </span>

                                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                                        {task.status}
                                    </span>
                                </div>

                            </div>

                            <div className="flex gap-2">

                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onEdit(task)}
                                >
                                    Edit
                                </Button>

                                <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => onDelete(task._id)}
                                >
                                    Delete
                                </Button>

                            </div>

                        </div>

                    </CardContent>
                </Card>

            ))}

        </div>
    );
}

export default TaskList;