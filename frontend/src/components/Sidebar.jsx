import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Plus,
  MessageSquare,
  MoreHorizontal,
  Trash2,
  Edit2,
  LogOut,
  Settings,
  ChevronLeft,
  ChevronRight,
  User,
} from 'lucide-react'
import SettingsModal from './SettingsModal'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3005'

export default function Sidebar({ 
  currentChatId, 
  conversations = [], 
  onChatSelect, 
  onNewChat,
  onDeleteChat,
  onRenameChat
}) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [editingChat, setEditingChat] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [menuOpen, setMenuOpen] = useState(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const handleDeleteChat = (chatId) => {
    if (onDeleteChat) onDeleteChat(chatId)
    setMenuOpen(null)
  }

  const handleUpdateTitle = (chatId) => {
    if (!editTitle.trim()) {
      setEditingChat(null)
      return
    }

    if (onRenameChat) {
      onRenameChat(chatId, editTitle.trim())
    }
    
    setEditingChat(null)
    setMenuOpen(null)
  }

  const startEditing = (chat) => {
    setEditingChat(chat.id || chat._id)
    setEditTitle(chat.title)
    setMenuOpen(null)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date

    if (diff < 86400000) {
      // Less than 24 hours
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } else if (diff < 604800000) {
      // Less than 7 days
      return date.toLocaleDateString([], { weekday: 'short' })
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }
  }

  return (
    <>
      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Header */}
        <div className="sidebar-header">
          <button onClick={onNewChat} className="new-chat-btn">
            <Plus className="w-5 h-5" />
            {!isCollapsed && <span>New chat</span>}
          </button>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="collapse-btn"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Chat List */}
        <div className="sidebar-content">
          {conversations.filter(c => c.messages.length > 0).length === 0 ? (
            <div className="sidebar-empty">
              {!isCollapsed && (
                <>
                  <div className="empty-icon-wrapper">
                    <MessageSquare className="w-8 h-8" />
                  </div>
                  <p>Your conversations<br />will appear here.</p>
                </>
              )}
            </div>
          ) : (
            <div className="chat-list">
              {!isCollapsed && <div className="chat-list-header">Recent</div>}
              {conversations.filter(c => c.messages.length > 0 && (c.id || c._id)).map((chat, idx) => (
                <div
                  key={chat.id || chat._id || `chat-${idx}`}
                  className={`chat-item ${currentChatId === (chat.id || chat._id) ? 'active' : ''}`}
                  onClick={() => onChatSelect(chat.id || chat._id)}
                >
                  <MessageSquare className="w-4 h-4 chat-icon" />
                  {!isCollapsed && (
                    <>
                      {editingChat === (chat.id || chat._id) ? (
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onBlur={() => handleUpdateTitle(chat.id || chat._id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleUpdateTitle(chat.id || chat._id)
                            if (e.key === 'Escape') setEditingChat(null)
                          }}
                          className="chat-title-input"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span className="chat-title">{chat.title}</span>
                      )}
                      <span className="chat-date">{formatDate(chat.updatedAt)}</span>
                      <button
                        className="chat-menu-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          setMenuOpen(menuOpen === (chat.id || chat._id) ? null : (chat.id || chat._id))
                        }}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {menuOpen === (chat.id || chat._id) && (
                        <div className="chat-menu">
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              startEditing(chat)
                            }}
                          >
                            <Edit2 className="w-4 h-4" />
                            Rename
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteChat(chat.id || chat._id)
                            }}
                            className="danger"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sidebar-footer">
          {!isCollapsed && user && (
            <div className="user-info">
              <div className="user-avatar">
                <User className="w-5 h-5" />
              </div>
              <div className="user-details">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
            </div>
          )}
          <div className="sidebar-actions">
            <button className="action-btn" title="Settings" onClick={() => setIsSettingsOpen(true)}>
              <Settings className="w-5 h-5" />
              {!isCollapsed && <span>Settings</span>}
            </button>
            <button onClick={handleLogout} className="action-btn" title="Log out">
              <LogOut className="w-5 h-5" />
              {!isCollapsed && <span>Log out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Click outside to close menu */}
      {menuOpen && (
        <div className="menu-overlay" onClick={() => setMenuOpen(null)} />
      )}

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />

      <style>{`
        .sidebar {
          width: 260px;
          height: 100vh;
          background: #faf8f5;
          border-right: 1px solid #e8e4dc;
          display: flex;
          flex-direction: column;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 100;
          font-family: 'Inter', sans-serif;
        }

        .sidebar.collapsed {
          width: 80px;
        }

        .sidebar-header {
          padding: 24px 16px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .new-chat-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 16px;
          background: #1a1a1a;
          color: #fff;
          border: none;
          border-radius: 9999px;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .new-chat-btn:hover {
          background: #333;
        }

        .sidebar.collapsed .new-chat-btn {
          flex: none;
          width: 48px;
          height: 48px;
          padding: 0;
        }

        .collapse-btn {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border: 1px solid #1a1a1a;
          border-radius: 8px;
          color: #1a1a1a;
          cursor: pointer;
          transition: all 0.2s;
        }

        .collapse-btn:hover {
          background: #f5f5f5;
        }

        .sidebar.collapsed .collapse-btn {
          display: none;
        }

        .sidebar-content {
          flex: 1;
          overflow-y: auto;
          padding: 14px 10px;
        }

        .chat-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .chat-list-header {
          padding: 6px 10px;
          font-size: 12px;
          font-weight: 600;
          color: #888;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .chat-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          position: relative;
        }

        .chat-item:hover {
          background: rgba(0,0,0,0.03);
        }

        .chat-item.active {
          background: rgba(0,0,0,0.05);
          font-weight: 500;
        }

        .chat-icon {
          color: #1a1a1a;
          opacity: 0.5;
          flex-shrink: 0;
        }

        .chat-title {
          flex: 1;
          font-size: 14px;
          color: #1a1a1a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .chat-title-input {
          flex: 1;
          padding: 4px 8px;
          border: 1px solid #1a1a1a;
          border-radius: 6px;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          background: white;
          color: #1a1a1a;
          outline: none;
        }

        .chat-date {
          font-size: 11px;
          color: #888;
          flex-shrink: 0;
        }

        .sidebar-footer {
          padding: 20px 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .user-info {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px;
          background: white;
          border: 1px solid #eaeaea;
          border-radius: 9999px;
          margin-bottom: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.02);
        }

        .user-avatar {
          width: 32px;
          height: 32px;
          background: #1a1a1a;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
        }

        .user-details {
          display: flex;
          flex-direction: column;
        }

        .user-name {
          font-size: 13px;
          font-weight: 600;
          color: #1a1a1a;
          line-height: 1.2;
        }

        .user-email {
          font-size: 11px;
          color: #888;
          line-height: 1.2;
        }

        .action-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px;
          background: none;
          border: none;
          font-family: 'Inter', sans-serif;
          font-size: 14px;
          font-weight: 500;
          color: #1a1a1a;
          cursor: pointer;
          transition: all 0.2s;
        }

        .action-btn:hover {
          background: rgba(0,0,0,0.03);
          border-radius: 8px;
        }

        .sidebar.collapsed .action-btn {
          justify-content: center;
          padding: 10px;
        }

        .sidebar.collapsed .action-btn span {
          display: none;
        }

        .sidebar-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px;
          color: #888;
          gap: 12px;
          text-align: center;
          height: 100%;
        }
        
        .empty-icon-wrapper {
          color: #ccc;
          margin-bottom: 4px;
        }

        .chat-menu-btn {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: none;
          border: none;
          border-radius: 6px;
          color: #1a1a1a;
          opacity: 0;
          cursor: pointer;
          transition: all 0.2s;
        }

        .chat-item:hover .chat-menu-btn {
          opacity: 0.5;
        }

        .chat-menu-btn:hover {
          opacity: 1 !important;
          background: rgba(0,0,0,0.05);
        }

        .chat-menu {
          position: absolute;
          top: 100%;
          right: 0;
          background: white;
          border: 1px solid #eaeaea;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
          padding: 6px;
          z-index: 1000;
          min-width: 140px;
        }

        .chat-menu button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: none;
          border: none;
          border-radius: 6px;
          font-family: 'Inter', sans-serif;
          font-size: 13px;
          color: #1a1a1a;
          cursor: pointer;
        }

        .chat-menu button:hover {
          background: #f5f5f5;
        }

        .chat-menu button.danger {
          color: #dc2626;
        }
      `}</style>
    </>
  )
}
