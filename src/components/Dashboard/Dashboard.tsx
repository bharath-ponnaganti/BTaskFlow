import React, { useState, useMemo } from 'react';
import { Plus, BarChart3, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { useTasks } from '../../hooks/useTasks';
import { useAuth } from '../../hooks/useAuth';
import { TaskCard } from './TaskCard';
import { TaskModal } from './TaskModal';
import { TaskFilters } from './TaskFilters';
import { StatsCard } from './StatsCard';
import { ChatBot } from '../Chatbot/ChatBot';
import { Task } from '../../types';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { tasks, loading, createTask, updateTask, deleteTask } = useTasks(user?.id);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // ✅ Popup state
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupColor, setPopupColor] = useState('bg-gray-700'); // default

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const categoryMatch = selectedCategory === 'All' || task.category === selectedCategory;
      const priorityMatch = selectedPriority === 'All' || task.priority === selectedPriority.toLowerCase();
      const statusMatch =
        selectedStatus === 'All' ||
        (selectedStatus === 'Completed' && task.completed) ||
        (selectedStatus === 'Pending' && !task.completed);

      return categoryMatch && priorityMatch && statusMatch;
    });
  }, [tasks, selectedCategory, selectedPriority, selectedStatus]);

  // Stats
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const highPriority = tasks.filter(task => task.priority === 'high' && !task.completed).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, highPriority, completionRate };
  }, [tasks]);

  // ✅ Popup handler
  const triggerPopup = (message: string, color: string) => {
    setPopupMessage(message);
    setPopupColor(color);
    setShowPopup(true);
    setTimeout(() => setShowPopup(false), 2000);
  };

  const handleCreateTask = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleSaveTask = async (
    taskData: Omit<Task, 'id' | 'created_at' | 'updated_at' | 'user_id'>
  ) => {
    if (editingTask) {
      await updateTask(editingTask.id, taskData);
      triggerPopup('✅ Task updated successfully!', 'bg-blue-600');
    } else {
      await createTask(taskData);
      triggerPopup('✅ Task created successfully!', 'bg-green-600');
    }
    setIsModalOpen(false);
    setEditingTask(null);
  };

  const handleToggleComplete = async (id: string, completed: boolean) => {
    await updateTask(id, { completed });
    triggerPopup(
      completed ? '🎉 Task marked as completed!' : '⏳ Task marked as pending!',
      completed ? 'bg-emerald-600' : 'bg-yellow-600'
    );
  };

  const handleDeleteTask = async (id: string) => {
    await deleteTask(id);
    triggerPopup('🗑️ Task deleted successfully!', 'bg-red-600');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.user_metadata?.full_name || 'User'}!
          </h1>
          <p className="text-gray-600">Here's what you have on your plate today.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatsCard
            title="Total Tasks"
            value={stats.total}
            icon={BarChart3}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            description="All time"
          />
          <StatsCard
            title="Completed"
            value={stats.completed}
            icon={CheckCircle}
            color="bg-gradient-to-br from-emerald-500 to-emerald-600"
            description={`${stats.completionRate}% completion rate`}
          />
          <StatsCard
            title="Pending"
            value={stats.pending}
            icon={Clock}
            color="bg-gradient-to-br from-yellow-500 to-yellow-600"
            description="Remaining tasks"
          />
          <StatsCard
            title="High Priority"
            value={stats.highPriority}
            icon={AlertTriangle}
            color="bg-gradient-to-br from-red-500 to-red-600"
            description="Needs attention"
          />
        </div>

        {/* Filters */}
        <TaskFilters
          selectedCategory={selectedCategory}
          selectedPriority={selectedPriority}
          selectedStatus={selectedStatus}
          onCategoryChange={setSelectedCategory}
          onPriorityChange={setSelectedPriority}
          onStatusChange={setSelectedStatus}
        />

        {/* Tasks */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Your Tasks ({filteredTasks.length})
          </h2>
          <button
            onClick={handleCreateTask}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {tasks.length === 0 ? 'No tasks yet' : 'No tasks match your filters'}
            </h3>
            <p className="text-gray-600 mb-4">
              {tasks.length === 0
                ? 'Get started by creating your first task'
                : 'Try adjusting your filters or create a new task'}
            </p>
            <button
              onClick={handleCreateTask}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              <Plus className="w-4 h-4" />
              <span>Create Task</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTasks.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggleComplete={handleToggleComplete}
                onEdit={handleEditTask}
                onDelete={handleDeleteTask}
              />
            ))}
          </div>
        )}
      </div>

      {/* Task Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        task={editingTask}
      />

      {/* ChatBot */}
      <ChatBot tasks={tasks} isOpen={isChatOpen} onToggle={() => setIsChatOpen(!isChatOpen)} />

      {/* ✅ Popup (center bottom with colors) */}
      {showPopup && (
        <div
          className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 ${popupColor} text-white px-6 py-3 rounded-lg shadow-lg animate-fade-in`}
        >
          {popupMessage}
        </div>
      )}
    </div>
  );
};
