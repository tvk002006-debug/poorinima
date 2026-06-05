import { useState, useEffect, useCallback, useMemo } from 'react';

const STORAGE_KEY = 'chatgpt_conversations';

export default function useConversations() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);

  // Load from localStorage on mount
  useEffect(() => {
    loadFromStorage();
  }, []);

  // Save to localStorage whenever conversations or activeId changes
  useEffect(() => {
    if (conversations.length > 0) {
      const validConversations = conversations.filter(c => c.messages.length > 0);
      saveToStorage(validConversations, activeId);
    }
  }, [conversations, activeId]);

  const loadFromStorage = useCallback(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const { data, lastActiveId } = JSON.parse(stored);
        if (data && data.length > 0) {
          setConversations(data);
          
          // Create a brand new chat on refresh instead of opening the last active one
          setTimeout(() => createConversation(), 0);
        } else {
          // Create initial conversation if empty
          createConversation();
        }
      } else {
        createConversation();
      }
    } catch (error) {
      console.error('Failed to load conversations from storage:', error);
      createConversation();
    }
  }, []);

  const saveToStorage = useCallback((data, currentId) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        data,
        lastActiveId: currentId
      }));
    } catch (error) {
      console.error('Failed to save conversations to storage:', error);
    }
  }, []);

  const generateId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  };

  const createConversation = useCallback(() => {
    setConversations(prev => {
      // Prevent accumulating multiple empty chats
      const emptyChat = prev.find(c => c.messages.length === 0);
      if (emptyChat) {
        setActiveId(emptyChat.id);
        return prev;
      }

      const newChat = {
        id: generateId(),
        title: 'New Chat',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: []
      };

      setActiveId(newChat.id);
      const updated = [newChat, ...prev];
      return updated.sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  const selectConversation = useCallback((id) => {
    setActiveId(id);
  }, []);

  const deleteConversation = useCallback((id) => {
    setConversations(prev => {
      const updated = prev.filter(c => c.id !== id);
      
      // If we deleted the active one, switch to another
      if (id === activeId) {
        if (updated.length > 0) {
          setActiveId(updated[0].id);
        } else {
          // If all deleted, create a new one asynchronously
          setTimeout(createConversation, 0);
          setActiveId(null);
        }
      }
      
      if (updated.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      }
      
      return updated;
    });
  }, [activeId]);

  const renameConversation = useCallback((id, newTitle) => {
    setConversations(prev => prev.map(c => 
      c.id === id ? { ...c, title: newTitle, updatedAt: Date.now() } : c
    ));
  }, []);

  const addMessage = useCallback((message) => {
    setConversations(prev => {
      return prev.map(c => {
        if (c.id === activeId) {
          const updatedChat = {
            ...c,
            updatedAt: Date.now(),
            messages: [...c.messages, { ...message, id: generateId(), timestamp: Date.now() }]
          };

          // Auto-generate title on first user message if it's "New Chat"
          if (c.messages.length === 0 && message.role === 'user' && c.title === 'New Chat') {
            const title = message.content.length > 30 
              ? message.content.substring(0, 30) + '...'
              : message.content;
            updatedChat.title = title;
          }

          return updatedChat;
        }
        return c;
      }).sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, [activeId]);

  const activeConversation = useMemo(() => 
    conversations.find(c => c.id === activeId) || null
  , [conversations, activeId]);

  return {
    conversations,
    activeId,
    activeConversation,
    createConversation,
    selectConversation,
    deleteConversation,
    renameConversation,
    addMessage,
    loadFromStorage,
    saveToStorage
  };
}
