import { useTodo } from "../context";
import TodoForm from "../components/TodoForm";
import TodoItem from "../components/TodoItem";
import FilterBar from "../components/FilterBar";
import BulkBar from "../components/BulkBar";
import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

function TasksPage({
    shown,
    openCount,
    search,
    onSearch,
    listView,
    onChangeView,
    tags,
    onClearFilters,
    canClearFilters,
    selectedIds,
    selectedCount,
    onToggleSelect,
    onToggleSelectAll,
    onCompleteSelected,
    onDeleteSelected,
}) {
    const { todos } = useTodo()

    return (
        <>
            <PageHeader title="Tasks" description="Add, find and organise everything you need to do." />
            <Card title="New task" className="mb-6">
                <TodoForm />
            </Card>
            {todos.length === 0 ? (
                <Card className="text-center py-10">
                    <p className="text-lg font-medium text-text">No todos yet</p>
                    <p className="mt-1 text-sm text-muted">Add your first task above.</p>
                </Card>
            ) : (
                <>
                    <p aria-live="polite" className="mb-4 text-sm font-medium text-muted">
                        {openCount} {openCount === 1 ? 'task' : 'tasks'} left
                    </p>
                    <Card className="mb-4">
                        <FilterBar
                            search={search}
                            onSearch={onSearch}
                            view={listView}
                            onChange={onChangeView}
                            tags={tags}
                            onClear={onClearFilters}
                            canClear={canClearFilters}
                        />
                    </Card>
                    {shown.length > 0 && (
                        <BulkBar
                            shownCount={shown.length}
                            selectedCount={selectedCount}
                            onToggleAll={onToggleSelectAll}
                            onComplete={onCompleteSelected}
                            onDelete={onDeleteSelected}
                        />
                    )}
                    {shown.length === 0 ? (
                        <Card className="text-center py-8">
                            <p className="mb-3 text-muted">No tasks match your search or filters.</p>
                            <Button variant="secondary" onClick={onClearFilters}>
                                Clear all filters
                            </Button>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {shown.map((todo) => (
                                <TodoItem
                                    key={todo.id}
                                    todo={todo}
                                    selected={selectedIds.has(todo.id)}
                                    onSelect={onToggleSelect}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}
        </>
    )
}

export default TasksPage
