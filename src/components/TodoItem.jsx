import { useState } from "react";
import { useTodo } from "../context";

function TodoItem({ todo }) {
    const [isTodoEditable,setIsTodoEditable]=useState(false)
    const [todoMsg,setTodoMsg]=useState(todo.todo)
    const {updateTodo,deleteTodo,toggleComplete}  = useTodo()
    const isDone = Boolean(todo.Completed ?? todo.completed)

    const editTodo = () =>{
        updateTodo(todo.id,{...todo,todo:todoMsg})
        setIsTodoEditable(false)
    }
    const toggleCompleted = () =>{
        toggleComplete(todo.id)
    }
    return (
        <div
            className={`flex flex-wrap items-start gap-2 p-4 min-h-[7rem] rounded-xl border border-black/10 shadow-md duration-300 text-black ${
                isDone ? "bg-[#c6e9a7]" : "bg-[#ccbed7]"
            }`}
        >
            <input
                type="checkbox"
                className="cursor-pointer mt-2"
                checked={isDone}
                onChange={toggleCompleted}
            />
            <input
                type="text"
                className={`flex-1 min-w-0 border outline-none bg-transparent rounded-lg py-1 ${
                    isTodoEditable ? "border-black/10 px-2" : "border-transparent"
                } ${isDone ? "line-through" : ""}`}
                value={todoMsg}
                onChange={(e) => setTodoMsg(e.target.value)}
                readOnly={!isTodoEditable}
            />
            {/* Edit, Save Button */}
            <button
                className="ml-auto inline-flex w-8 h-8 rounded-lg text-sm border border-black/10 justify-center items-center bg-gray-50 hover:bg-gray-100 shrink-0 disabled:opacity-50"
                onClick={() => {
                    if (isDone) return;

                    if (isTodoEditable) {
                        editTodo();
                    } else setIsTodoEditable((prev) => !prev);
                }}
                disabled={isDone}
            >
                {isTodoEditable ? "📁" : "✏️"}
            </button>
            {/* Delete Todo Button */}
            <button
                className="inline-flex w-8 h-8 rounded-lg text-sm border border-black/10 justify-center items-center bg-gray-50 hover:bg-gray-100 shrink-0"
                onClick={() => deleteTodo(todo.id)}
            >
                ❌
            </button>
        </div>
    );
}

export default TodoItem;
