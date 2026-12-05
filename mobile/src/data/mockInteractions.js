const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60000).toISOString();
const hoursAgo = (h) => new Date(now - h * 3600000).toISOString();
export const INITIAL_DEMO_INTERESTS = [
    {
        id: 'int_recv_1',
        profileId: 'p2',
        direction: 'received',
        status: 'pending',
        note: 'Namaste! Our family loved your profile and educational background.',
        createdAt: hoursAgo(2),
        updatedAt: hoursAgo(2),
    },
    {
        id: 'int_recv_2',
        profileId: 'p4',
        direction: 'received',
        status: 'pending',
        note: 'Would love to connect and know more about your family.',
        createdAt: hoursAgo(5),
        updatedAt: hoursAgo(5),
    },
    {
        id: 'int_sent_1',
        profileId: 'p1',
        direction: 'sent',
        status: 'accepted',
        note: 'Namaste Simran ji, felt a wonderful alignment in values.',
        createdAt: hoursAgo(28),
        updatedAt: hoursAgo(12),
    },
    {
        id: 'int_sent_2',
        profileId: 'p5',
        direction: 'sent',
        status: 'pending',
        createdAt: hoursAgo(9),
        updatedAt: hoursAgo(9),
    },
    {
        id: 'int_recv_declined',
        profileId: 'p3',
        direction: 'received',
        status: 'declined',
        createdAt: hoursAgo(48),
        updatedAt: hoursAgo(40),
    },
];
export const INITIAL_DEMO_CHATS = [
    {
        id: 'thread_p1',
        profileId: 'p1',
        unreadCount: 1,
        updatedAt: minsAgo(18),
        messages: [
            {
                id: 'm1',
                threadId: 'thread_p1',
                sender: 'them',
                text: 'Namaste! Thank you for sending the interest. My parents also really liked your profile.',
                createdAt: hoursAgo(12),
                read: true,
            },
            {
                id: 'm2',
                threadId: 'thread_p1',
                sender: 'me',
                text: 'Namaste! Really happy to connect. How has your week been in Patiala?',
                createdAt: hoursAgo(10),
                read: true,
            },
            {
                id: 'm3',
                threadId: 'thread_p1',
                sender: 'them',
                text: 'Busy with a product release, but heading home for Gurpurab prep! Would love to speak over a call this weekend.',
                createdAt: minsAgo(18),
                read: false,
            },
        ],
    },
];
export const INITIAL_DEMO_NOTIFICATIONS = [
    {
        id: 'notif_1',
        type: 'new_interest',
        title: 'New Interest Received',
        body: 'Ananya Sharma (Doctor, Delhi) expressed interest in your profile.',
        profileId: 'p2',
        read: false,
        createdAt: hoursAgo(2),
    },
    {
        id: 'notif_2',
        type: 'accepted_interest',
        title: 'Interest Accepted!',
        body: 'Simran Kaur accepted your interest. Start a conversation now.',
        profileId: 'p1',
        read: false,
        createdAt: hoursAgo(12),
    },
    {
        id: 'notif_3',
        type: 'new_message',
        title: 'New Message from Simran',
        body: 'Would love to speak over a call this weekend.',
        profileId: 'p1',
        read: false,
        createdAt: minsAgo(18),
    },
    {
        id: 'notif_4',
        type: 'profile_view',
        title: 'Profile View',
        body: 'Neha Jain from Jaipur viewed your profile.',
        profileId: 'p4',
        read: true,
        createdAt: hoursAgo(6),
    },
    {
        id: 'notif_5',
        type: 'verification_update',
        title: 'Verification Ready',
        body: 'Complete your demo profile verification to earn the Gold Verified badge.',
        read: true,
        createdAt: hoursAgo(24),
    },
];
export const DEMO_CHAT_REPLIES = [
    'Namaste! Bahut achha laga aapse baat karke. Tell me more about your hobbies and family.',
    'That sounds wonderful! Our families value mutual respect and warmth too.',
    'Sure, my parents and I are free this Sunday evening if you would like to speak.',
    'Thank you for sharing! Looking forward to knowing you better.',
];
