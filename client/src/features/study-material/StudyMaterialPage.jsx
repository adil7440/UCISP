import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GroupList } from './GroupList';
import { GroupChat } from './GroupChat';
import { GroupInfoModal } from './GroupInfoModal';
import { CreateGroupModal } from './CreateGroupModal';
import { AddStudentModal } from './AddStudentModal';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const StudyMaterialPage = () => {
  const { user, isAdmin, isFaculty } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);

  // Mobile navigation state
  const [mobileView, setMobileView] = useState('list'); // 'list' or 'chat'

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await api.get('/study-groups');
      if (res.data.success) {
        setGroups(res.data.groups);

        // Check if query param specifies a group
        const targetId = searchParams.get('group');
        if (targetId) {
          const matched = res.data.groups.find((g) => g._id === targetId);
          if (matched) {
            setSelectedGroup(matched);
            setMobileView('chat');
          } else if (res.data.groups.length > 0) {
            setSelectedGroup(res.data.groups[0]);
          }
        } else if (res.data.groups.length > 0 && !selectedGroup) {
          setSelectedGroup(res.data.groups[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load study groups:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleSelectGroup = (group) => {
    setSelectedGroup(group);
    setSearchParams({ group: group._id });
    setMobileView('chat');
    // Clear unread count locally
    setGroups((prev) =>
      prev.map((g) => (g._id === group._id ? { ...g, unreadCount: 0 } : g))
    );
  };

  const currentUserId = user?._id || user?.id;
  const isOwner = isAdmin || isFaculty;

  return (
    <div className="h-[calc(100vh-10rem)] min-h-[550px] bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col animate-in fade-in duration-300">
      {/* 2-Pane Responsive WhatsApp-style Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Group List */}
        <div
          className={`w-full md:w-80 lg:w-96 shrink-0 h-full ${
            mobileView === 'chat' ? 'hidden md:block' : 'block'
          }`}
        >
          <GroupList
            groups={groups}
            selectedGroupId={selectedGroup?._id}
            onSelectGroup={handleSelectGroup}
            onOpenCreateGroup={() => setIsCreateModalOpen(true)}
            loading={loading}
          />
        </div>

        {/* Right Section - Group Chat Content */}
        <div
          className={`flex-1 h-full ${
            mobileView === 'list' ? 'hidden md:block' : 'block'
          }`}
        >
          <GroupChat
            group={selectedGroup}
            onBackToList={() => setMobileView('list')}
            onOpenGroupInfo={() => setIsInfoModalOpen(true)}
            onMessageSent={fetchGroups}
          />
        </div>
      </div>

      {/* Group Info Modal */}
      <GroupInfoModal
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
        group={selectedGroup}
        isOwner={isOwner}
        onOpenAddStudent={() => setIsAddStudentModalOpen(true)}
        onGroupUpdated={fetchGroups}
      />

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onGroupCreated={(newGroup) => {
          fetchGroups();
          handleSelectGroup(newGroup);
        }}
      />

      {/* Add Student by SRN Modal (Mandatory Feature) */}
      <AddStudentModal
        isOpen={isAddStudentModalOpen}
        onClose={() => setIsAddStudentModalOpen(false)}
        group={selectedGroup}
        onStudentAdded={fetchGroups}
      />
    </div>
  );
};

