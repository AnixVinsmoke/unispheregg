export interface UserPreferences {
    visibility: "campus" | "friends";
    presence: boolean;
    messages: "campus" | "friends";
    notifications: boolean;
    reducedMotion: boolean;
}

export interface ProfileCompletion {
    percent: number;
    missingFields: Array<"fullName" | "academic" | "bio" | "interests" | "profilePicture" | "coverPhoto">;
}

export interface User {
    id: number;
    email: string;
    studentId: string;
    handle?: string | null;
    fullName: string | null;
    department: string | null;
    course: string | null;
    semester: string | null;
    section: string | null;
    bio: string | null;
    interests?: string;
    profilePicture: string | null;
    coverPhoto?: string | null;
    accountStatus: "pending" | "approved" | "rejected";
    emailVerified: boolean;
    profileComplete: boolean;
    completion?: ProfileCompletion;
    isAdmin: boolean;
    isDemo?: boolean;
    preferences?: UserPreferences;
}

export type RelationshipStatus = "self" | "none" | "friends" | "outgoing_pending" | "incoming_pending";

export interface PublicProfile {
    id: number;
    full_name: string | null;
    handle?: string | null;
    department: string | null;
    course: string | null;
    semester: string | null;
    section: string | null;
    bio: string | null;
    interests?: string;
    profile_picture: string | null;
    cover_photo?: string | null;
    created_at: string | null;
    is_online?: boolean;
    can_message?: boolean;
    visibility_restricted?: boolean;
    relationship?: RelationshipStatus;
    post_count: number;
    photo_count?: number;
    like_count: number;
    club_count: number;
    friend_count?: number;
    mutual_friend_count?: number;
}

export interface PersonSummary {
    id: number;
    full_name: string | null;
    handle?: string | null;
    department: string | null;
    course: string | null;
    semester?: string | null;
    profile_picture: string | null;
    is_online: boolean;
    mutual_count: number;
    relationship?: RelationshipStatus;
    requested_at?: string | null;
    connected_at?: string | null;
}

export interface BlockedUser {
    id: number;
    full_name: string | null;
    department: string | null;
    course: string | null;
    profile_picture: string | null;
    blocked_at: string | null;
}

export interface Post {
    id: number;
    user_id: number;
    content: string;
    image_url: string | null;
    video_url?: string | null;
    attachment_url?: string | null;
    attachment_name?: string | null;
    attachment_size?: number;
    attachment_mime?: string | null;
    study_subject?: string | null;
    share_count?: number;
    edited_at?: string | null;
    post_type: "post" | "announcement" | "study";
    created_at: string;
    updated_at: string;
    full_name: string | null;
    handle?: string | null;
    department: string | null;
    course: string | null;
    semester: string | null;
    section: string | null;
    profile_picture: string | null;
    like_count: number;
    comment_count: number;
    liked_by_me: boolean;
    saved_by_me: boolean;
}

export interface PostComment {
    id: number;
    post_id: number;
    user_id: number;
    content: string;
    created_at: string;
    full_name: string | null;
    department: string | null;
    profile_picture: string | null;
}

export interface Liker {
    user_id: number;
    full_name: string | null;
    department: string | null;
    profile_picture: string | null;
}

export interface StoryItem {
    id: number;
    user_id: number;
    media_url: string;
    media_type: "image" | "video";
    caption: string;
    created_at: number;
    expires_at: number;
    seen_by_me: boolean;
    view_count: number;
}

export interface StoryGroup {
    user_id: number;
    full_name: string | null;
    department: string | null;
    profile_picture: string | null;
    has_unseen: boolean;
    stories: StoryItem[];
}

export interface Conversation {
    id: number;
    kind: "direct" | "group";
    name: string;
    avatar_color: string;
    my_role: "owner" | "member";
    unread_count: number;
    updated_at: string | null;
    member_count?: number;
    peer_last_read_id?: number;
    peer?: {
        id: number;
        full_name: string | null;
        handle?: string | null;
        department: string | null;
        course: string | null;
        profile_picture: string | null;
        is_online: boolean;
    };
    last_message: {
        id: number;
        sender_id: number;
        sender_name: string | null;
        body: string;
        created_at: string | null;
    } | null;
}

export interface ChatMessage {
    id: number;
    conversation_id: number;
    sender_id: number;
    sender_name: string | null;
    sender_picture: string | null;
    body: string;
    created_at: string;
    failed?: boolean;
    tempId?: string;
}

export interface ConversationMember {
    id: number;
    full_name: string | null;
    department: string | null;
    profile_picture: string | null;
    role: "owner" | "member";
    is_online: boolean;
}

export interface MediaItem {
    post_id: number;
    user_id: number;
    content: string;
    image_url: string | null;
    video_url: string | null;
    created_at: string;
    full_name: string | null;
    department: string | null;
    profile_picture: string | null;
    like_count: number;
    comment_count: number;
}

export interface CampusFile {
    id: number;
    user_id: number;
    post_id: number | null;
    title: string;
    subject: string;
    file_url: string;
    original_name: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
    uploader_name: string | null;
    uploader_department: string | null;
}

export interface MarketplaceListing {
    id: number;
    seller_id: number;
    title: string;
    description: string;
    price_inr: number;
    is_free: boolean;
    category: string;
    condition: string;
    image_url: string | null;
    status: "available" | "sold";
    created_at: string;
    updated_at: string;
    seller_name: string | null;
    seller_department: string | null;
    seller_picture: string | null;
}

export interface GlobalSearchResult {
    query: string;
    people: Array<{ id: number; full_name: string | null; handle: string | null; department: string | null; course: string | null; profile_picture: string | null }>;
    posts: Array<{ id: number; content: string; study_subject: string | null; created_at: string; full_name: string | null; department: string | null }>;
    events: Array<{ id: number; title: string; event_date: string; location: string | null }>;
    clubs: Array<{ id: number; name: string; description: string | null }>;
    listings: Array<{ id: number; title: string; price_inr: number; is_free: boolean; category: string; status: string }>;
    files: Array<{ id: number; title: string; subject: string; original_name: string; file_url: string }>;
}

export interface CampusEvent {
    id: number;
    title: string;
    description: string;
    event_date: string;
    event_time: string | null;
    location: string | null;
    created_by: number;
    creator_name: string | null;
    created_at: string;
    rsvp_count: number;
    going: boolean;
}

export type FeedFilter = "recent" | "following" | "announcements" | "study";

export interface Club {
    id: number;
    name: string;
    description: string | null;
    category?: string | null;
    accent_color?: string | null;
    status?: "pending" | "approved" | "rejected";
    members_can_post?: boolean;
    created_by: number;
    creator_name: string | null;
    creator_department?: string | null;
    creator_picture?: string | null;
    created_at: string;
    member_count: number;
    pending_request_count?: number;
    channel_count?: number;
    post_count?: number;
    joined: boolean;
    my_membership_status?: "approved" | "pending" | null;
    my_role?: "creator" | "member" | null;
    is_creator?: boolean;
}

export interface ClubMember {
    id: number;
    full_name: string | null;
    department: string | null;
    course: string | null;
    semester: string | null;
    profile_picture: string | null;
    role: "creator" | "member";
    status: "approved" | "pending";
    joined_at: string;
}

export interface ClubJoinRequest {
    id: number;
    full_name: string | null;
    department: string | null;
    course: string | null;
    semester: string | null;
    profile_picture: string | null;
    requested_at: string;
}

export interface ClubChannel {
    id: number;
    club_id: number;
    name: string;
    description: string | null;
    posting_mode: "creator_only" | "all_members";
    created_by: number;
    created_at: string;
    message_count?: number;
    last_message?: string | null;
}

export interface ClubChannelMessage {
    id: number;
    channel_id: number;
    sender_id: number;
    content: string;
    created_at: string;
    sender_name: string | null;
    sender_picture: string | null;
    sender_department: string | null;
}

export interface ClubPost {
    id: number;
    club_id: number;
    author_id: number;
    content: string;
    image_url: string | null;
    visibility: "public" | "members";
    pinned: boolean;
    created_at: string;
    updated_at: string;
    author_name: string | null;
    author_department: string | null;
    author_picture: string | null;
    like_count: number;
    comment_count: number;
    liked_by_me: boolean;
}

export interface ClubPostComment {
    id: number;
    club_post_id: number;
    user_id: number;
    content: string;
    created_at: string;
    full_name: string | null;
    department: string | null;
    profile_picture: string | null;
}

export interface AdminClubRow {
    id: number;
    name: string;
    description: string | null;
    category: string | null;
    accent_color: string | null;
    status: "pending" | "approved" | "rejected";
    created_by: number;
    creator_name: string | null;
    creator_email: string | null;
    creator_department: string | null;
    member_count: number;
    channel_count: number;
    created_at: string;
}

export interface LostFoundItem {
    id: number;
    title: string;
    description: string;
    item_type: "lost" | "found";
    location: string | null;
    contact: string | null;
    status: "open" | "resolved";
    created_by: number;
    creator_name: string | null;
    created_at: string;
}

export interface NotificationItem {
    id: number;
    user_id: number;
    actor_id: number | null;
    type: string;
    message: string;
    post_id: number | null;
    is_read: boolean;
    created_at: string;
    actor_name: string | null;
    actor_profile_picture: string | null;
}

export interface PublicReview {
    id: number;
    rating: number;
    title: string;
    body: string;
    authorLabel: string;
    department: string;
    course: string;
    createdAt: string;
    updatedAt: string;
}

export interface MyReview {
    id: number;
    rating: number;
    title: string;
    body: string;
    publicConsent: boolean;
    status: "pending" | "approved" | "rejected" | "withdrawn";
    createdAt: string;
    updatedAt: string;
}

export interface GooglePlacesData {
    name: string;
    rating: number | null;
    userRatingCount: number;
    googleMapsUri: string;
    reviews: Array<{
        authorName: string;
        rating: number;
        text: string;
        relativeTime: string;
    }>;
}

export interface AdminUserRow {
    id: number;
    email: string;
    student_id: string;
    email_verified: boolean;
    account_status: "pending" | "approved" | "rejected";
    is_admin: boolean;
    full_name: string | null;
    department: string | null;
    course: string | null;
    semester: string | null;
    section: string | null;
    bio: string | null;
    profile_picture: string | null;
    profile_complete: boolean;
    created_at: string;
}

export interface AdminReviewRow {
    id: number;
    user_id: number;
    rating: number;
    title: string | null;
    body: string;
    public_consent: boolean;
    status: "pending" | "approved" | "rejected" | "withdrawn";
    created_at: string;
    updated_at: string;
    full_name: string | null;
    email: string;
    student_id: string;
    department: string | null;
    course: string | null;
}
