import  { createContext, useState, useEffect, useCallback, useContext } from 'react';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
// Đảm bảo đường dẫn import đúng với cấu trúc dự án của bạn
import { getDocumentsByUserAndType } from '../api/documentApi';
import { fetchAllRepliedDocs, fetchRepliedDocsByUserId } from '../api/repliedDocApi';

// 1. Tạo Context
const NotificationContext = createContext();

// Hàm helper để lấy thông tin user từ token
const getUserInfo = () => {
  const token = Cookies.get('accessToken');
  if (!token) return { role: null, userId: null };
  try {
    const decodedToken = jwtDecode(token);
    return { role: decodedToken.role, userId: decodedToken.userId };
  } catch (error) {
    console.error("Error decoding token in NotificationContext:", error);
    return { role: null, userId: null };
  }
};

// 2. Tạo Provider Component
// eslint-disable-next-line react/prop-types
export const NotificationProvider = ({ children }) => {
  const [unreadDocCount, setUnreadDocCount] = useState(0);
  const [pendingReplyCount, setPendingReplyCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  // Lưu thông tin user vào state của context
  const [userInfo, setUserInfo] = useState({ role: null, userId: null });

  // Lấy thông tin user khi Provider được mount
  useEffect(() => {
    setUserInfo(getUserInfo());
  }, []);

  // Hàm fetch số đếm (được useCallback để tránh tạo lại không cần thiết)
  const fetchNotificationCounts = useCallback(async () => {
    // Sử dụng userInfo từ state của context
    const { role, userId } = userInfo;

    // Chỉ fetch khi có đủ thông tin user
    if (!userId || !role) {
      console.log("[NotificationContext] No userId or role, skipping count fetch.");
      // Đảm bảo reset số đếm nếu user thay đổi hoặc logout (userInfo thay đổi)
      setUnreadDocCount(0);
      setPendingReplyCount(0);
      return;
    }

    setIsLoading(true);
    console.log(`[NotificationContext] Fetching counts for role: ${role}, userId: ${userId}`);

    let fetchedUnreadCount = 0;
    let fetchedPendingCount = 0;

    // Lấy số văn bản chưa đọc (chỉ cho staff)
    if (role === 'staff') {
      try {
        // Luôn gọi API vì có thể các phần khác của app cũng cần số này
        const receivedDocsResponse = await getDocumentsByUserAndType(userId, 'received', 1, 9999);
        if (receivedDocsResponse && receivedDocsResponse.success) {
          fetchedUnreadCount = receivedDocsResponse.data.filter(doc =>
            doc.assignedToUsers?.some(assignee =>
              (typeof assignee.userId === 'object' ? assignee.userId?._id : assignee.userId) === userId && !assignee.isRead
            )
          ).length;
        }
      } catch (error) {
        console.error("[NotificationContext] Error fetching unread document count:", error);
        // Không reset ở đây nếu lỗi, giữ giá trị cũ
      }
    } // Nếu không phải staff, fetchedUnreadCount mặc định là 0

    // Lấy số văn bản trả lời đang chờ xử lý (theo vai trò)
    try {
      let repliedDocsResponse;
      if (role === 'admin' || role === 'manager') {
        repliedDocsResponse = await fetchAllRepliedDocs(1, 9999);
      } else if (role === 'staff') {
        repliedDocsResponse = await fetchRepliedDocsByUserId(userId, 1, 9999);
      } else {
         repliedDocsResponse = { success: true, data: [] }; // Mặc định cho các role khác
      }


      if (repliedDocsResponse && repliedDocsResponse.success) {
        fetchedPendingCount = repliedDocsResponse.data.filter(doc => doc.status === 'pending').length;
      }
    } catch (error) {
      console.error(`[NotificationContext] Error fetching pending reply count for role ${role}:`, error);
       // Không reset ở đây nếu lỗi, giữ giá trị cũ
    }

    console.log(`[NotificationContext] Counts fetched - Unread: ${fetchedUnreadCount}, Pending: ${fetchedPendingCount}`);
    // Cập nhật state với kết quả mới
    setUnreadDocCount(fetchedUnreadCount);
    setPendingReplyCount(fetchedPendingCount);
    setIsLoading(false);

  }, [userInfo]); // Phụ thuộc vào userInfo

  // Fetch lần đầu khi có userInfo
  useEffect(() => {
    if (userInfo.userId && userInfo.role) {
      fetchNotificationCounts();
    }
    // Nếu userInfo bị null (logout), hàm fetch sẽ tự reset count
    else if (!userInfo.userId && !userInfo.role) {
         setUnreadDocCount(0);
         setPendingReplyCount(0);
    }
  }, [userInfo, fetchNotificationCounts]);


  // Giá trị mà Context cung cấp cho các component con
  const contextValue = {
    unreadDocCount,
    pendingReplyCount,
    isLoadingCounts: isLoading,
    refetchNotificationCounts: fetchNotificationCounts, // Hàm để các component khác gọi cập nhật
    userRole: userInfo.role, // Cung cấp role nếu cần
    userId: userInfo.userId   // Cung cấp userId nếu cần
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

// 3. Tạo Hook để sử dụng Context dễ dàng hơn
export const useNotificationContext = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotificationContext must be used within a NotificationProvider');
  }
  return context;
};
