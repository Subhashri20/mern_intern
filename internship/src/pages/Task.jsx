import TaskForm from "@/components/TaskForm"
import TaskList from "@/components/TaskList"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import API from "@/services/api"
import { useEffect, useState } from "react"

const Task = () => {
    const [tasks,setTasks]=useState([])
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        status: 'pending',
        priority: 'medium',
    })
    const [editing,setEditing]=useState(false)
    const [editId,setEditId]=useState(null)
    const fetchTasks=async()=>{
        try {
            const response = await API.get('/tasks/getTask')
            setTasks(response.data.data)
        } catch (error) {
            console.log("Error fetching tasks",error);
            
        }
    }
    useEffect(() => {
        let isCurrent = true
        const loadTasks = async () => {
            try {
                const response = await API.get('/tasks/getTask')
                if (isCurrent) {
                    setTasks(response.data.data)
                }
            } catch (error) {
                console.log("Error fetching tasks", error)
            }
        }
        loadTasks()
        return () => {
            isCurrent = false
        }
    },[])
    //creating and updating 
    const handleSubmit=async(e)=>{
        e.preventDefault()
        try {
            if(editing){
                await API.put(`tasks/update/${editId}`,formData)
                alert('Task updated successfully')
            }
            else{
                await API.post('/tasks/create',formData)
                alert('Task created successfully')
            }
        } catch (error) {
            console.log("Error saving Task",error);
            
        }
        fetchTasks()
        resetForm()
    }
    const resetForm=()=>{
        setFormData({
          title: '',
          description: '',
          status: 'pending',
          priority: 'medium',
        })
        setEditId(null)
        setEditing(false)
    }
    const handleEdit=(task)=>{
        setFormData({
            title:task.title,
            description:task.description,
            status:task.status,
            priority:task.priority
        })
        setEditId(task._id)
        setEditing(true)
    }
    const handleDelete=async(id)=>{
        try {
            await API.delete(`tasks/delete/${id}`)
            alert('Task deleted successfully')
        } catch (error) {
            console.log('Error deleting Task', error)
        }
    }
  return (
    <main className="task-page">
      <div className="task-container">
        <header className="task-heading">
          <h1>Task management</h1>
          <p>Manage daily tasks</p>
        </header>
        <Card className="task-form-card">
            <CardHeader>
                <CardTitle className="task-card-title">
                    {editing ? "Edit Task" :"Create Task"}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <TaskForm formData={formData} setFormData={setFormData} onSubmit={handleSubmit} editing={editing}/>
                {editing && <Button type="button" variant="outline" className="mt-3 w-full" onClick={resetForm}>Cancel editing</Button>}
            </CardContent>
        </Card>
        <section className="task-results">
            <h2>All Tasks: {tasks.length}</h2>
            <TaskList tasks={tasks} onEdit={handleEdit} onDelete={handleDelete}/>
        </section>
      </div>
    </main>
  )
}
export default Task