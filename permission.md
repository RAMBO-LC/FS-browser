# Complete Hardware Access Implementation Guide
## Camera and Microphone Detection & Permission System

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture Design](#2-architecture-design)
3. [File Structure](#3-file-structure)
4. [Core Components Implementation](#4-core-components-implementation)
5. [Platform-Specific Implementation](#5-platform-specific-implementation)
6. [JavaScript API Implementation](#6-javascript-api-implementation)
7. [IPC Communication](#7-ipc-communication)
8. [UI Components](#8-ui-components)
9. [Database Schema](#9-database-schema)
10. [Security Implementation](#10-security-implementation)
11. [Testing Strategy](#11-testing-strategy)
12. [Debugging Guide](#12-debugging-guide)
13. [Build Configuration](#13-build-configuration)
14. [Deployment Checklist](#14-deployment-checklist)

---

## 1. Project Overview

### Problem Statement
Your browser is not detecting or responding to website requests for camera/microphone permissions.

### Solution Components
- Permission management system
- Hardware device enumeration
- User permission dialogs
- JavaScript API bridge (navigator.mediaDevices)
- Platform-specific device access
- IPC communication layer
- Permission persistence storage

### Expected Outcome
Websites can request camera/microphone access, users see permission dialogs, and granted permissions allow hardware access.

---

## 2. Architecture Design

### High-Level Architecture
┌─────────────────────────────────────────────────────────────┐
│ Web Content │
│ (JavaScript: navigator.mediaDevices) │
└──────────────────────┬──────────────────────────────────────┘
│ IPC
┌──────────────────────▼──────────────────────────────────────┐
│ Renderer Process │
│ - MediaDevices Bindings │
│ - Stream Management │
│ - Constraint Validation │
└──────────────────────┬──────────────────────────────────────┘
│ IPC
┌──────────────────────▼──────────────────────────────────────┐
│ Browser Process │
│ ┌──────────────────────────────────────────────────┐ │
│ │ Permission Manager │ │
│ │ - Check permissions │ │
│ │ - Request permissions │ │
│ │ - Store decisions │ │
│ └──────────────┬───────────────────────────────────┘ │
│ │ │
│ ┌──────────────▼───────────────────────────────────┐ │
│ │ Media Device Manager │ │
│ │ - Enumerate devices │ │
│ │ - Validate capabilities │ │
│ │ - Manage device access │ │
│ └──────────────┬───────────────────────────────────┘ │
│ │ │
│ ┌──────────────▼───────────────────────────────────┐ │
│ │ Platform Media Handler │ │
│ │ - OS-specific device access │ │
│ │ - Stream capture │ │
│ │ - Device monitoring │ │
│ └──────────────┬───────────────────────────────────┘ │
└─────────────────┼───────────────────────────────────────────┘
│
┌─────────────────▼───────────────────────────────────────────┐
│ Operating System │
│ - Camera Drivers (V4L2/AVFoundation/DirectShow) │
│ - Microphone Drivers (ALSA/CoreAudio/WASAPI) │
└─────────────────────────────────────────────────────────────┘

text


### Data Flow Diagram
Website Request Flow:
━━━━━━━━━━━━━━━━━━━━

navigator.mediaDevices.getUserMedia({video: true})
↓
Validate constraints & check user gesture
↓
Send IPC: REQUEST_MEDIA_DEVICES
↓
Browser Process: Check permission status
↓
5a. If PROMPT → Show Permission Dialog → User Decision
5b. If GRANTED → Skip to step 6
5c. If DENIED → Return error
↓
Enumerate matching devices
↓
Platform-specific: Open device & start capture
↓
Create MediaStream handle
↓
Send IPC: MEDIA_DEVICES_GRANTED
↓
Create MediaStream object in renderer
↓
Return to website
text


---

## 3. File Structure

### Complete Directory Layout
src/
├── browser/
│ ├── permissions/
│ │ ├── permission_manager.h
│ │ ├── permission_manager.cpp
│ │ ├── media_permission_context.h
│ │ ├── media_permission_context.cpp
│ │ ├── permission_database.h
│ │ └── permission_database.cpp
│ │
│ ├── media/
│ │ ├── media_device_manager.h
│ │ ├── media_device_manager.cpp
│ │ ├── media_stream_manager.h
│ │ ├── media_stream_manager.cpp
│ │ ├── device_enumerator.h
│ │ ├── device_enumerator.cpp
│ │ │
│ │ ├── platform/
│ │ │ ├── windows/
│ │ │ │ ├── camera_capture_win.h
│ │ │ │ ├── camera_capture_win.cpp
│ │ │ │ ├── audio_capture_win.h
│ │ │ │ └── audio_capture_win.cpp
│ │ │ │
│ │ │ ├── linux/
│ │ │ │ ├── camera_capture_linux.h
│ │ │ │ ├── camera_capture_linux.cpp
│ │ │ │ ├── audio_capture_linux.h
│ │ │ │ └── audio_capture_linux.cpp
│ │ │ │
│ │ │ └── mac/
│ │ │ ├── camera_capture_mac.h
│ │ │ ├── camera_capture_mac.mm
│ │ │ ├── audio_capture_mac.h
│ │ │ └── audio_capture_mac.mm
│ │ │
│ │ └── constraints/
│ │ ├── media_constraints.h
│ │ ├── media_constraints.cpp
│ │ ├── constraint_validator.h
│ │ └── constraint_validator.cpp
│ │
│ ├── ipc/
│ │ ├── media_device_messages.h
│ │ ├── permission_messages.h
│ │ └── message_handlers.cpp
│ │
│ └── ui/
│ ├── permission_dialog.h
│ ├── permission_dialog.cpp
│ ├── media_indicator.h
│ └── media_indicator.cpp
│
├── renderer/
│ ├── media/
│ │ ├── navigator_media_devices.h
│ │ ├── navigator_media_devices.cpp
│ │ ├── media_stream.h
│ │ ├── media_stream.cpp
│ │ ├── media_stream_track.h
│ │ ├── media_stream_track.cpp
│ │ └── user_media_request.h
│ │
│ └── bindings/
│ ├── media_devices_bindings.h
│ ├── media_devices_bindings.cpp
│ └── v8_media_stream.cpp
│
├── common/
│ ├── media_device_info.h
│ ├── media_stream_types.h
│ ├── permission_types.h
│ └── constants.h
│
└── ui/
├── dialogs/
│ ├── permission_bubble.h
│ ├── permission_bubble.cpp
│ ├── permission_prompt.ui (Qt/GTK/etc.)
│ └── permission_styles.css
│
└── resources/
├── camera_icon.svg
├── microphone_icon.svg
└── permission_icons.svg

text


---

## 4. Core Components Implementation

### 4.1 Permission Manager

#### File: `src/browser/permissions/permission_manager.h`

```cpp
#ifndef BROWSER_PERMISSIONS_PERMISSION_MANAGER_H_
#define BROWSER_PERMISSIONS_PERMISSION_MANAGER_H_

#include <string>
#include <memory>
#include <functional>
#include "common/permission_types.h"
#include "permission_database.h"

namespace browser {

class PermissionManager {
public:
    using PermissionCallback = std::function<void(PermissionStatus)>;
    
    PermissionManager();
    ~PermissionManager();
    
    // Initialize the permission manager
    bool Initialize();
    
    // Check current permission status for an origin
    PermissionStatus CheckPermission(
        const std::string& origin,
        PermissionType type);
    
    // Request permission from user (shows dialog if needed)
    void RequestPermission(
        const std::string& origin,
        PermissionType type,
        bool user_gesture,
        PermissionCallback callback);
    
    // Request multiple permissions at once
    void RequestPermissions(
        const std::string& origin,
        const std::vector<PermissionType>& types,
        bool user_gesture,
        std::function<void(const std::vector<PermissionStatus>&)> callback);
    
    // Store permission decision
    void SetPermission(
        const std::string& origin,
        PermissionType type,
        PermissionStatus status,
        bool persistent = true);
    
    // Revoke permission
    void RevokePermission(
        const std::string& origin,
        PermissionType type);
    
    // Revoke all permissions for an origin
    void RevokeAllPermissions(const std::string& origin);
    
    // Get all permissions for an origin
    std::vector<PermissionRecord> GetPermissionsForOrigin(
        const std::string& origin);
    
    // Reset all permissions (for testing/privacy)
    void ResetAllPermissions();

private:
    std::unique_ptr<PermissionDatabase> database_;
    
    // Check if user gesture is required
    bool RequiresUserGesture(PermissionType type);
    
    // Show permission dialog
    void ShowPermissionDialog(
        const std::string& origin,
        const std::vector<PermissionType>& types,
        std::function<void(const std::vector<PermissionStatus>&)> callback);
};

} // namespace browser

#endif // BROWSER_PERMISSIONS_PERMISSION_MANAGER_H_
File: src/browser/permissions/permission_manager.cpp
C++

#include "permission_manager.h"
#include "browser/ui/permission_dialog.h"
#include "common/logging.h"

namespace browser {

PermissionManager::PermissionManager() 
    : database_(std::make_unique<PermissionDatabase>()) {
}

PermissionManager::~PermissionManager() = default;

bool PermissionManager::Initialize() {
    if (!database_->Initialize()) {
        LOG(ERROR) << "Failed to initialize permission database";
        return false;
    }
    return true;
}

PermissionStatus PermissionManager::CheckPermission(
    const std::string& origin,
    PermissionType type) {
    
    // Check database for existing permission
    auto status = database_->GetPermission(origin, type);
    
    // Check if permission has expired
    if (status != PermissionStatus::NOT_SET) {
        if (database_->IsPermissionExpired(origin, type)) {
            database_->RemovePermission(origin, type);
            return PermissionStatus::NOT_SET;
        }
    }
    
    return status;
}

void PermissionManager::RequestPermission(
    const std::string& origin,
    PermissionType type,
    bool user_gesture,
    PermissionCallback callback) {
    
    // Check if user gesture is required
    if (RequiresUserGesture(type) && !user_gesture) {
        LOG(WARNING) << "Permission request requires user gesture";
        callback(PermissionStatus::DENIED);
        return;
    }
    
    // Check HTTPS requirement for sensitive permissions
    if ((type == PermissionType::CAMERA || type == PermissionType::MICROPHONE) &&
        !origin.starts_with("https://") && 
        !origin.starts_with("http://localhost")) {
        LOG(WARNING) << "HTTPS required for camera/microphone access";
        callback(PermissionStatus::DENIED);
        return;
    }
    
    // Check existing permission
    auto existing = CheckPermission(origin, type);
    if (existing != PermissionStatus::NOT_SET) {
        callback(existing);
        return;
    }
    
    // Show permission dialog
    ShowPermissionDialog(origin, {type}, 
        [this, callback](const std::vector<PermissionStatus>& results) {
            if (!results.empty()) {
                callback(results[0]);
            }
        });
}

void PermissionManager::RequestPermissions(
    const std::string& origin,
    const std::vector<PermissionType>& types,
    bool user_gesture,
    std::function<void(const std::vector<PermissionStatus>&)> callback) {
    
    std::vector<PermissionStatus> results;
    std::vector<PermissionType> types_to_request;
    
    // Check existing permissions
    for (const auto& type : types) {
        auto status = CheckPermission(origin, type);
        if (status != PermissionStatus::NOT_SET) {
            results.push_back(status);
        } else {
            types_to_request.push_back(type);
            results.push_back(PermissionStatus::NOT_SET);
        }
    }
    
    // If all already decided, return immediately
    if (types_to_request.empty()) {
        callback(results);
        return;
    }
    
    // Check user gesture requirement
    for (const auto& type : types_to_request) {
        if (RequiresUserGesture(type) && !user_gesture) {
            // Replace NOT_SET with DENIED for those requiring gesture
            for (size_t i = 0; i < types.size(); ++i) {
                if (results[i] == PermissionStatus::NOT_SET) {
                    results[i] = PermissionStatus::DENIED;
                }
            }
            callback(results);
            return;
        }
    }
    
    // Show dialog for undecided permissions
    ShowPermissionDialog(origin, types_to_request,
        [this, callback, results, types, types_to_request](
            const std::vector<PermissionStatus>& dialog_results) mutable {
            
            // Merge results
            size_t dialog_index = 0;
            for (size_t i = 0; i < results.size(); ++i) {
                if (results[i] == PermissionStatus::NOT_SET) {
                    results[i] = dialog_results[dialog_index++];
                }
            }
            
            callback(results);
        });
}

void PermissionManager::SetPermission(
    const std::string& origin,
    PermissionType type,
    PermissionStatus status,
    bool persistent) {
    
    if (persistent) {
        database_->SetPermission(origin, type, status);
    }
    
    // TODO: Notify observers of permission change
}

void PermissionManager::RevokePermission(
    const std::string& origin,
    PermissionType type) {
    database_->RemovePermission(origin, type);
}

void PermissionManager::RevokeAllPermissions(const std::string& origin) {
    database_->RemoveAllPermissionsForOrigin(origin);
}

std::vector<PermissionRecord> PermissionManager::GetPermissionsForOrigin(
    const std::string& origin) {
    return database_->GetAllPermissionsForOrigin(origin);
}

void PermissionManager::ResetAllPermissions() {
    database_->ClearAllPermissions();
}

bool PermissionManager::RequiresUserGesture(PermissionType type) {
    switch (type) {
        case PermissionType::CAMERA:
        case PermissionType::MICROPHONE:
        case PermissionType::GEOLOCATION:
            return true;
        default:
            return false;
    }
}

void PermissionManager::ShowPermissionDialog(
    const std::string& origin,
    const std::vector<PermissionType>& types,
    std::function<void(const std::vector<PermissionStatus>&)> callback) {
    
    // Create and show dialog
    auto dialog = std::make_unique<PermissionDialog>();
    dialog->SetOrigin(origin);
    dialog->SetPermissionTypes(types);
    dialog->SetCallback([this, origin, types, callback](
        PermissionDialogResult result) {
        
        std::vector<PermissionStatus> statuses;
        
        for (const auto& type : types) {
            PermissionStatus status;
            
            if (result.allowed) {
                status = PermissionStatus::GRANTED;
            } else {
                status = PermissionStatus::DENIED;
            }
            
            // Store decision if user chose to remember
            if (result.remember) {
                SetPermission(origin, type, status, true);
            }
            
            statuses.push_back(status);
        }
        
        callback(statuses);
    });
    
    dialog->Show();
}

} // namespace browser
4.2 Permission Types
File: src/common/permission_types.h
C++

#ifndef COMMON_PERMISSION_TYPES_H_
#define COMMON_PERMISSION_TYPES_H_

#include <string>
#include <chrono>

namespace browser {

enum class PermissionType {
    CAMERA,
    MICROPHONE,
    GEOLOCATION,
    NOTIFICATIONS,
    CLIPBOARD,
    MIDI,
    SCREEN_CAPTURE,
    UNKNOWN
};

enum class PermissionStatus {
    GRANTED,
    DENIED,
    NOT_SET
};

struct PermissionRecord {
    std::string origin;
    PermissionType type;
    PermissionStatus status;
    std::chrono::system_clock::time_point granted_time;
    std::chrono::system_clock::time_point expiry_time;
    bool persistent;
};

inline std::string PermissionTypeToString(PermissionType type) {
    switch (type) {
        case PermissionType::CAMERA:
            return "camera";
        case PermissionType::MICROPHONE:
            return "microphone";
        case PermissionType::GEOLOCATION:
            return "geolocation";
        case PermissionType::NOTIFICATIONS:
            return "notifications";
        case PermissionType::CLIPBOARD:
            return "clipboard";
        case PermissionType::MIDI:
            return "midi";
        case PermissionType::SCREEN_CAPTURE:
            return "screen-capture";
        default:
            return "unknown";
    }
}

inline PermissionType StringToPermissionType(const std::string& str) {
    if (str == "camera") return PermissionType::CAMERA;
    if (str == "microphone") return PermissionType::MICROPHONE;
    if (str == "geolocation") return PermissionType::GEOLOCATION;
    if (str == "notifications") return PermissionType::NOTIFICATIONS;
    if (str == "clipboard") return PermissionType::CLIPBOARD;
    if (str == "midi") return PermissionType::MIDI;
    if (str == "screen-capture") return PermissionType::SCREEN_CAPTURE;
    return PermissionType::UNKNOWN;
}

} // namespace browser

#endif // COMMON_PERMISSION_TYPES_H_
4.3 Permission Database
File: src/browser/permissions/permission_database.h
C++

#ifndef BROWSER_PERMISSIONS_PERMISSION_DATABASE_H_
#define BROWSER_PERMISSIONS_PERMISSION_DATABASE_H_

#include <string>
#include <vector>
#include <memory>
#include "common/permission_types.h"

// Forward declaration for SQLite
struct sqlite3;

namespace browser {

class PermissionDatabase {
public:
    PermissionDatabase();
    ~PermissionDatabase();
    
    // Initialize database connection
    bool Initialize();
    
    // Get permission status
    PermissionStatus GetPermission(
        const std::string& origin,
        PermissionType type);
    
    // Set permission
    bool SetPermission(
        const std::string& origin,
        PermissionType type,
        PermissionStatus status,
        int expiry_days = 90);
    
    // Remove permission
    bool RemovePermission(
        const std::string& origin,
        PermissionType type);
    
    // Remove all permissions for origin
    bool RemoveAllPermissionsForOrigin(const std::string& origin);
    
    // Get all permissions for origin
    std::vector<PermissionRecord> GetAllPermissionsForOrigin(
        const std::string& origin);
    
    // Check if permission expired
    bool IsPermissionExpired(
        const std::string& origin,
        PermissionType type);
    
    // Clear all permissions
    bool ClearAllPermissions();
    
    // Clean up expired permissions
    bool CleanupExpiredPermissions();

private:
    sqlite3* db_;
    std::string db_path_;
    
    // Create database schema
    bool CreateSchema();
    
    // Execute SQL statement
    bool ExecuteSQL(const std::string& sql);
};

} // namespace browser

#endif // BROWSER_PERMISSIONS_PERMISSION_DATABASE_H_
File: src/browser/permissions/permission_database.cpp
C++

#include "permission_database.h"
#include <sqlite3.h>
#include <chrono>
#include "common/logging.h"
#include "common/file_utils.h"

namespace browser {

namespace {

const char kCreateTableSQL[] = R"(
    CREATE TABLE IF NOT EXISTS permissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        origin TEXT NOT NULL,
        permission_type TEXT NOT NULL,
        status INTEGER NOT NULL,
        granted_timestamp INTEGER NOT NULL,
        expiry_timestamp INTEGER,
        UNIQUE(origin, permission_type)
    );
    CREATE INDEX IF NOT EXISTS idx_origin ON permissions(origin);
    CREATE INDEX IF NOT EXISTS idx_expiry ON permissions(expiry_timestamp);
)";

int64_t TimePointToTimestamp(std::chrono::system_clock::time_point tp) {
    return std::chrono::duration_cast<std::chrono::seconds>(
        tp.time_since_epoch()).count();
}

std::chrono::system_clock::time_point TimestampToTimePoint(int64_t ts) {
    return std::chrono::system_clock::time_point(
        std::chrono::seconds(ts));
}

} // namespace

PermissionDatabase::PermissionDatabase() : db_(nullptr) {
    // Get database path from user data directory
    db_path_ = file_utils::GetUserDataPath() + "/permissions.db";
}

PermissionDatabase::~PermissionDatabase() {
    if (db_) {
        sqlite3_close(db_);
    }
}

bool PermissionDatabase::Initialize() {
    int result = sqlite3_open(db_path_.c_str(), &db_);
    if (result != SQLITE_OK) {
        LOG(ERROR) << "Failed to open permission database: " 
                   << sqlite3_errmsg(db_);
        return false;
    }
    
    if (!CreateSchema()) {
        LOG(ERROR) << "Failed to create database schema";
        return false;
    }
    
    // Clean up expired permissions on startup
    CleanupExpiredPermissions();
    
    return true;
}

bool PermissionDatabase::CreateSchema() {
    return ExecuteSQL(kCreateTableSQL);
}

bool PermissionDatabase::ExecuteSQL(const std::string& sql) {
    char* error_msg = nullptr;
    int result = sqlite3_exec(db_, sql.c_str(), nullptr, nullptr, &error_msg);
    
    if (result != SQLITE_OK) {
        LOG(ERROR) << "SQL error: " << (error_msg ? error_msg : "unknown");
        if (error_msg) {
            sqlite3_free(error_msg);
        }
        return false;
    }
    
    return true;
}

PermissionStatus PermissionDatabase::GetPermission(
    const std::string& origin,
    PermissionType type) {
    
    const char* sql = R"(
        SELECT status FROM permissions 
        WHERE origin = ? AND permission_type = ?
        AND (expiry_timestamp IS NULL OR expiry_timestamp > ?)
    )";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        LOG(ERROR) << "Failed to prepare statement: " << sqlite3_errmsg(db_);
        return PermissionStatus::NOT_SET;
    }
    
    auto now = std::chrono::system_clock::now();
    int64_t now_ts = TimePointToTimestamp(now);
    
    sqlite3_bind_text(stmt, 1, origin.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, PermissionTypeToString(type).c_str(), 
                      -1, SQLITE_TRANSIENT);
    sqlite3_bind_int64(stmt, 3, now_ts);
    
    PermissionStatus status = PermissionStatus::NOT_SET;
    
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        int status_int = sqlite3_column_int(stmt, 0);
        status = static_cast<PermissionStatus>(status_int);
    }
    
    sqlite3_finalize(stmt);
    return status;
}

bool PermissionDatabase::SetPermission(
    const std::string& origin,
    PermissionType type,
    PermissionStatus status,
    int expiry_days) {
    
    const char* sql = R"(
        INSERT OR REPLACE INTO permissions 
        (origin, permission_type, status, granted_timestamp, expiry_timestamp)
        VALUES (?, ?, ?, ?, ?)
    )";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        LOG(ERROR) << "Failed to prepare statement: " << sqlite3_errmsg(db_);
        return false;
    }
    
    auto now = std::chrono::system_clock::now();
    int64_t now_ts = TimePointToTimestamp(now);
    
    int64_t expiry_ts = 0;
    if (expiry_days > 0) {
        auto expiry = now + std::chrono::hours(24 * expiry_days);
        expiry_ts = TimePointToTimestamp(expiry);
    }
    
    sqlite3_bind_text(stmt, 1, origin.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, PermissionTypeToString(type).c_str(), 
                      -1, SQLITE_TRANSIENT);
    sqlite3_bind_int(stmt, 3, static_cast<int>(status));
    sqlite3_bind_int64(stmt, 4, now_ts);
    
    if (expiry_ts > 0) {
        sqlite3_bind_int64(stmt, 5, expiry_ts);
    } else {
        sqlite3_bind_null(stmt, 5);
    }
    
    result = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    
    return result == SQLITE_DONE;
}

bool PermissionDatabase::RemovePermission(
    const std::string& origin,
    PermissionType type) {
    
    const char* sql = R"(
        DELETE FROM permissions 
        WHERE origin = ? AND permission_type = ?
    )";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        return false;
    }
    
    sqlite3_bind_text(stmt, 1, origin.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, PermissionTypeToString(type).c_str(), 
                      -1, SQLITE_TRANSIENT);
    
    result = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    
    return result == SQLITE_DONE;
}

bool PermissionDatabase::RemoveAllPermissionsForOrigin(
    const std::string& origin) {
    
    const char* sql = "DELETE FROM permissions WHERE origin = ?";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        return false;
    }
    
    sqlite3_bind_text(stmt, 1, origin.c_str(), -1, SQLITE_TRANSIENT);
    
    result = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    
    return result == SQLITE_DONE;
}

std::vector<PermissionRecord> PermissionDatabase::GetAllPermissionsForOrigin(
    const std::string& origin) {
    
    std::vector<PermissionRecord> records;
    
    const char* sql = R"(
        SELECT permission_type, status, granted_timestamp, expiry_timestamp
        FROM permissions WHERE origin = ?
    )";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        return records;
    }
    
    sqlite3_bind_text(stmt, 1, origin.c_str(), -1, SQLITE_TRANSIENT);
    
    while (sqlite3_step(stmt) == SQLITE_ROW) {
        PermissionRecord record;
        record.origin = origin;
        
        const char* type_str = reinterpret_cast<const char*>(
            sqlite3_column_text(stmt, 0));
        record.type = StringToPermissionType(type_str);
        
        record.status = static_cast<PermissionStatus>(
            sqlite3_column_int(stmt, 1));
        
        record.granted_time = TimestampToTimePoint(
            sqlite3_column_int64(stmt, 2));
        
        if (sqlite3_column_type(stmt, 3) != SQLITE_NULL) {
            record.expiry_time = TimestampToTimePoint(
                sqlite3_column_int64(stmt, 3));
        }
        
        records.push_back(record);
    }
    
    sqlite3_finalize(stmt);
    return records;
}

bool PermissionDatabase::IsPermissionExpired(
    const std::string& origin,
    PermissionType type) {
    
    const char* sql = R"(
        SELECT expiry_timestamp FROM permissions 
        WHERE origin = ? AND permission_type = ?
    )";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        return false;
    }
    
    sqlite3_bind_text(stmt, 1, origin.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, PermissionTypeToString(type).c_str(), 
                      -1, SQLITE_TRANSIENT);
    
    bool expired = false;
    
    if (sqlite3_step(stmt) == SQLITE_ROW) {
        if (sqlite3_column_type(stmt, 0) != SQLITE_NULL) {
            int64_t expiry_ts = sqlite3_column_int64(stmt, 0);
            auto now = std::chrono::system_clock::now();
            int64_t now_ts = TimePointToTimestamp(now);
            expired = now_ts > expiry_ts;
        }
    }
    
    sqlite3_finalize(stmt);
    return expired;
}

bool PermissionDatabase::ClearAllPermissions() {
    return ExecuteSQL("DELETE FROM permissions");
}

bool PermissionDatabase::CleanupExpiredPermissions() {
    auto now = std::chrono::system_clock::now();
    int64_t now_ts = TimePointToTimestamp(now);
    
    const char* sql = R"(
        DELETE FROM permissions 
        WHERE expiry_timestamp IS NOT NULL AND expiry_timestamp <= ?
    )";
    
    sqlite3_stmt* stmt;
    int result = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
    
    if (result != SQLITE_OK) {
        return false;
    }
    
    sqlite3_bind_int64(stmt, 1, now_ts);
    
    result = sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    
    return result == SQLITE_DONE;
}

} // namespace browser
4.4 Media Device Manager
File: src/browser/media/media_device_manager.h
C++

#ifndef BROWSER_MEDIA_MEDIA_DEVICE_MANAGER_H_
#define BROWSER_MEDIA_MEDIA_DEVICE_MANAGER_H_

#include <string>
#include <vector>
#include <memory>
#include <functional>
#include "common/media_stream_types.h"

namespace browser {

class DeviceEnumerator;
class MediaStreamManager;

class MediaDeviceManager {
public:
    using DeviceInfoCallback = std::function<void(
        const std::vector<MediaDeviceInfo>&)>;
    using StreamCallback = std::function<void(
        bool success, 
        const std::string& stream_id,
        const std::string& error)>;
    
    MediaDeviceManager();
    ~MediaDeviceManager();
    
    // Initialize device manager
    bool Initialize();
    
    // Enumerate all available devices
    void EnumerateDevices(
        bool permissions_granted,
        DeviceInfoCallback callback);
    
    // Open media stream with constraints
    void OpenMediaStream(
        const std::string& origin,
        const MediaStreamConstraints& constraints,
        StreamCallback callback);
    
    // Close media stream
    void CloseMediaStream(const std::string& stream_id);
    
    // Check if device type is available
    bool HasCameras();
    bool HasMicrophones();
    bool HasSpeakers();
    
    // Get device by ID
    MediaDeviceInfo GetDeviceInfo(const std::string& device_id);

private:
    std::unique_ptr<DeviceEnumerator> enumerator_;
    std::unique_ptr<MediaStreamManager> stream_manager_;
    
    // Cache of device list
    std::vector<MediaDeviceInfo> device_cache_;
    bool cache_valid_;
    
    // Refresh device cache
    void RefreshDeviceCache();
    
    // Handle device changes (hotplug)
    void OnDeviceChanged();
};

} // namespace browser

#endif // BROWSER_MEDIA_MEDIA_DEVICE_MANAGER_H_
File: src/common/media_stream_types.h
C++

#ifndef COMMON_MEDIA_STREAM_TYPES_H_
#define COMMON_MEDIA_STREAM_TYPES_H_

#include <string>
#include <vector>
#include <map>

namespace browser {

enum class MediaDeviceKind {
    AUDIO_INPUT,
    VIDEO_INPUT,
    AUDIO_OUTPUT
};

struct MediaDeviceInfo {
    std::string device_id;
    std::string group_id;
    MediaDeviceKind kind;
    std::string label;
    
    std::string KindAsString() const {
        switch (kind) {
            case MediaDeviceKind::AUDIO_INPUT:
                return "audioinput";
            case MediaDeviceKind::VIDEO_INPUT:
                return "videoinput";
            case MediaDeviceKind::AUDIO_OUTPUT:
                return "audiooutput";
        }
        return "unknown";
    }
};

struct MediaTrackConstraints {
    // Common constraints
    std::string device_id;
    std::string group_id;
    
    // Video constraints
    struct {
        int min_width = 0;
        int max_width = 0;
        int ideal_width = 0;
        
        int min_height = 0;
        int max_height = 0;
        int ideal_height = 0;
        
        double min_frame_rate = 0.0;
        double max_frame_rate = 0.0;
        double ideal_frame_rate = 0.0;
        
        std::string facing_mode; // "user", "environment", "left", "right"
    } video;
    
    // Audio constraints
    struct {
        bool echo_cancellation = true;
        bool noise_suppression = true;
        bool auto_gain_control = true;
        
        int sample_rate = 0;
        int sample_size = 0;
        int channel_count = 0;
    } audio;
};

struct MediaStreamConstraints {
    bool audio = false;
    bool video = false;
    
    MediaTrackConstraints audio_constraints;
    MediaTrackConstraints video_constraints;
};

struct MediaStreamTrack {
    std::string id;
    std::string kind; // "audio" or "video"
    std::string label;
    bool enabled = true;
    bool muted = false;
    std::string ready_state; // "live" or "ended"
    
    MediaDeviceInfo device_info;
};

struct MediaStream {
    std::string id;
    std::vector<MediaStreamTrack> audio_tracks;
    std::vector<MediaStreamTrack> video_tracks;
    bool active = true;
};

} // namespace browser

#endif // COMMON_MEDIA_STREAM_TYPES_H_
5. Platform-Specific Implementation
5.1 Windows Implementation
File: src/browser/media/platform/windows/camera_capture_win.h
C++

#ifndef BROWSER_MEDIA_PLATFORM_WINDOWS_CAMERA_CAPTURE_WIN_H_
#define BROWSER_MEDIA_PLATFORM_WINDOWS_CAMERA_CAPTURE_WIN_H_

#include <windows.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfreadwrite.h>
#include <vector>
#include <string>
#include <memory>

namespace browser {

class CameraCaptureWindows {
public:
    CameraCaptureWindows();
    ~CameraCaptureWindows();
    
    // Initialize Media Foundation
    static bool InitializeMediaFoundation();
    static void ShutdownMediaFoundation();
    
    // Enumerate video capture devices
    std::vector<MediaDeviceInfo> EnumerateDevices();
    
    // Open device for capture
    bool OpenDevice(const std::string& device_id);
    
    // Start capturing
    bool StartCapture();
    
    // Stop capturing
    void StopCapture();
    
    // Close device
    void CloseDevice();
    
    // Get current frame
    bool GetFrame(void** data, size_t* size);
    
    // Set capture format
    bool SetCaptureFormat(int width, int height, double fps);

private:
    IMFMediaSource* media_source_;
    IMFSourceReader* source_reader_;
    IMFActivate** devices_;
    UINT32 device_count_;
    
    bool is_capturing_;
    
    // Helper methods
    bool ConfigureSourceReader();
    HRESULT GetDeviceFriendlyName(IMFActivate* device, std::wstring& name);
};

} // namespace browser

#endif // BROWSER_MEDIA_PLATFORM_WINDOWS_CAMERA_CAPTURE_WIN_H_
File: src/browser/media/platform/windows/camera_capture_win.cpp
C++

#include "camera_capture_win.h"
#include <mferror.h>
#include <comdef.h>
#include "common/logging.h"

#pragma comment(lib, "mfplat.lib")
#pragma comment(lib, "mf.lib")
#pragma comment(lib, "mfreadwrite.lib")
#pragma comment(lib, "mfuuid.lib")

namespace browser {

namespace {

bool g_mf_initialized = false;

} // namespace

CameraCaptureWindows::CameraCaptureWindows()
    : media_source_(nullptr),
      source_reader_(nullptr),
      devices_(nullptr),
      device_count_(0),
      is_capturing_(false) {
}

CameraCaptureWindows::~CameraCaptureWindows() {
    CloseDevice();
    
    if (devices_) {
        for (UINT32 i = 0; i < device_count_; i++) {
            if (devices_[i]) {
                devices_[i]->Release();
            }
        }
        CoTaskMemFree(devices_);
    }
}

bool CameraCaptureWindows::InitializeMediaFoundation() {
    if (g_mf_initialized) {
        return true;
    }
    
    HRESULT hr = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);
    if (FAILED(hr)) {
        LOG(ERROR) << "Failed to initialize COM";
        return false;
    }
    
    hr = MFStartup(MF_VERSION);
    if (FAILED(hr)) {
        LOG(ERROR) << "Failed to initialize Media Foundation";
        CoUninitialize();
        return false;
    }
    
    g_mf_initialized = true;
    return true;
}

void CameraCaptureWindows::ShutdownMediaFoundation() {
    if (g_mf_initialized) {
        MFShutdown();
        CoUninitialize();
        g_mf_initialized = false;
    }
}

std::vector<MediaDeviceInfo> CameraCaptureWindows::EnumerateDevices() {
    std::vector<MediaDeviceInfo> devices;
    
    if (!g_mf_initialized) {
        LOG(ERROR) << "Media Foundation not initialized";
        return devices;
    }
    
    // Create attributes for video capture devices
    IMFAttributes* attributes = nullptr;
    HRESULT hr = MFCreateAttributes(&attributes, 1);
    if (FAILED(hr)) {
        LOG(ERROR) << "Failed to create attributes";
        return devices;
    }
    
    // Set attribute for video capture devices
    hr = attributes->SetGUID(
        MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE,
        MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID);
    
    if (FAILED(hr)) {
        attributes->Release();
        return devices;
    }
    
    // Enumerate devices
    if (devices_) {
        for (UINT32 i = 0; i < device_count_; i++) {
            if (devices_[i]) {
                devices_[i]->Release();
            }
        }
        CoTaskMemFree(devices_);
        devices_ = nullptr;
    }
    
    hr = MFEnumDeviceSources(attributes, &devices_, &device_count_);
    attributes->Release();
    
    if (FAILED(hr)) {
        LOG(ERROR) << "Failed to enumerate devices";
        return devices;
    }
    
    // Get device information
    for (UINT32 i = 0; i < device_count_; i++) {
        MediaDeviceInfo info;
        info.kind = MediaDeviceKind::VIDEO_INPUT;
        
        // Get device ID (symbolic link)
        WCHAR* symbolic_link = nullptr;
        UINT32 length = 0;
        hr = devices_[i]->GetAllocatedString(
            MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_SYMBOLIC_LINK,
            &symbolic_link,
            &length);
        
        if (SUCCEEDED(hr) && symbolic_link) {
            // Convert to UTF-8
            int size = WideCharToMultiByte(CP_UTF8, 0, symbolic_link, -1, 
                                          nullptr, 0, nullptr, nullptr);
            if (size > 0) {
                std::vector<char> buffer(size);
                WideCharToMultiByte(CP_UTF8, 0, symbolic_link, -1,
                                   buffer.data(), size, nullptr, nullptr);
                info.device_id = buffer.data();
            }
            CoTaskMemFree(symbolic_link);
        }
        
        // Get friendly name
        std::wstring friendly_name;
        if (SUCCEEDED(GetDeviceFriendlyName(devices_[i], friendly_name))) {
            int size = WideCharToMultiByte(CP_UTF8, 0, friendly_name.c_str(), 
                                          -1, nullptr, 0, nullptr, nullptr);
            if (size > 0) {
                std::vector<char> buffer(size);
                WideCharToMultiByte(CP_UTF8, 0, friendly_name.c_str(), -1,
                                   buffer.data(), size, nullptr, nullptr);
                info.label = buffer.data();
            }
        }
        
        // Generate group ID (could be enhanced)
        info.group_id = info.device_id;
        
        devices.push_back(info);
    }
    
    return devices;
}

bool CameraCaptureWindows::OpenDevice(const std::string& device_id) {
    if (!g_mf_initialized) {
        return false;
    }
    
    // Find device with matching ID
    IMFActivate* target_device = nullptr;
    for (UINT32 i = 0; i < device_count_; i++) {
        WCHAR* symbolic_link = nullptr;
        UINT32 length = 0;
        HRESULT hr = devices_[i]->GetAllocatedString(
            MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_SYMBOLIC_LINK,
            &symbolic_link,
            &length);
        
        if (SUCCEEDED(hr) && symbolic_link) {
            int size = WideCharToMultiByte(CP_UTF8, 0, symbolic_link, -1,
                                          nullptr, 0, nullptr, nullptr);
            std::vector<char> buffer(size);
            WideCharToMultiByte(CP_UTF8, 0, symbolic_link, -1,
                               buffer.data(), size, nullptr, nullptr);
            
            if (device_id == buffer.data()) {
                target_device = devices_[i];
            }
            
            CoTaskMemFree(symbolic_link);
            
            if (target_device) {
                break;
            }
        }
    }
    
    if (!target_device) {
        LOG(ERROR) << "Device not found: " << device_id;
        return false;
    }
    
    // Activate device
    HRESULT hr = target_device->ActivateObject(
        IID_PPV_ARGS(&media_source_));
    
    if (FAILED(hr)) {
        LOG(ERROR) << "Failed to activate device";
        return false;
    }
    
    // Create source reader
    hr = MFCreateSourceReaderFromMediaSource(
        media_source_,
        nullptr,
        &source_reader_);
    
    if (FAILED(hr)) {
        LOG(ERROR) << "Failed to create source reader";
        media_source_->Release();
        media_source_ = nullptr;
        return false;
    }
    
    return ConfigureSourceReader();
}

bool CameraCaptureWindows::ConfigureSourceReader() {
    // Configure to receive RGB32 frames
    IMFMediaType* media_type = nullptr;
    HRESULT hr = MFCreateMediaType(&media_type);
    
    if (FAILED(hr)) {
        return false;
    }
    
    hr = media_type->SetGUID(MF_MT_MAJOR_TYPE, MFMediaType_Video);
    if (SUCCEEDED(hr)) {
        hr = media_type->SetGUID(MF_MT_SUBTYPE, MFVideoFormat_RGB32);
    }
    
    if (SUCCEEDED(hr)) {
        hr = source_reader_->SetCurrentMediaType(
            (DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM,
            nullptr,
            media_type);
    }
    
    media_type->Release();
    
    return SUCCEEDED(hr);
}

bool CameraCaptureWindows::StartCapture() {
    if (!source_reader_ || is_capturing_) {
        return false;
    }
    
    is_capturing_ = true;
    return true;
}

void CameraCaptureWindows::StopCapture() {
    is_capturing_ = false;
}

void CameraCaptureWindows::CloseDevice() {
    StopCapture();
    
    if (source_reader_) {
        source_reader_->Release();
        source_reader_ = nullptr;
    }
    
    if (media_source_) {
        media_source_->Shutdown();
        media_source_->Release();
        media_source_ = nullptr;
    }
}

bool CameraCaptureWindows::GetFrame(void** data, size_t* size) {
    if (!source_reader_ || !is_capturing_) {
        return false;
    }
    
    DWORD stream_flags = 0;
    LONGLONG timestamp = 0;
    IMFSample* sample = nullptr;
    
    HRESULT hr = source_reader_->ReadSample(
        (DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM,
        0,
        nullptr,
        &stream_flags,
        &timestamp,
        &sample);
    
    if (FAILED(hr) || !sample) {
        return false;
    }
    
    // Get media buffer
    IMFMediaBuffer* buffer = nullptr;
    hr = sample->ConvertToContiguousBuffer(&buffer);
    
    if (SUCCEEDED(hr)) {
        BYTE* buffer_data = nullptr;
        DWORD buffer_length = 0;
        
        hr = buffer->Lock(&buffer_data, nullptr, &buffer_length);
        
        if (SUCCEEDED(hr)) {
            *data = buffer_data;
            *size = buffer_length;
            // Note: Caller must unlock buffer after use
            // buffer->Unlock();
        }
        
        buffer->Release();
    }
    
    sample->Release();
    
    return SUCCEEDED(hr);
}

bool CameraCaptureWindows::SetCaptureFormat(int width, int height, double fps) {
    if (!source_reader_) {
        return false;
    }
    
    // Enumerate available formats and find closest match
    // This is a simplified version
    IMFMediaType* media_type = nullptr;
    HRESULT hr = MFCreateMediaType(&media_type);
    
    if (FAILED(hr)) {
        return false;
    }
    
    hr = media_type->SetGUID(MF_MT_MAJOR_TYPE, MFMediaType_Video);
    if (SUCCEEDED(hr)) {
        hr = media_type->SetGUID(MF_MT_SUBTYPE, MFVideoFormat_RGB32);
    }
    if (SUCCEEDED(hr)) {
        hr = MFSetAttributeSize(media_type, MF_MT_FRAME_SIZE, width, height);
    }
    if (SUCCEEDED(hr) && fps > 0) {
        hr = MFSetAttributeRatio(media_type, MF_MT_FRAME_RATE, 
                                 (UINT32)(fps * 1000), 1000);
    }
    
    if (SUCCEEDED(hr)) {
        hr = source_reader_->SetCurrentMediaType(
            (DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM,
            nullptr,
            media_type);
    }
    
    media_type->Release();
    
    return SUCCEEDED(hr);
}

HRESULT CameraCaptureWindows::GetDeviceFriendlyName(
    IMFActivate* device, 
    std::wstring& name) {
    
    WCHAR* friendly_name = nullptr;
    UINT32 length = 0;
    
    HRESULT hr = device->GetAllocatedString(
        MF_DEVSOURCE_ATTRIBUTE_FRIENDLY_NAME,
        &friendly_name,
        &length);
    
    if (SUCCEEDED(hr) && friendly_name) {
        name = friendly_name;
        CoTaskMemFree(friendly_name);
    }
    
    return hr;
}

} // namespace browser
5.2 Linux Implementation
File: src/browser/media/platform/linux/camera_capture_linux.h
C++

#ifndef BROWSER_MEDIA_PLATFORM_LINUX_CAMERA_CAPTURE_LINUX_H_
#define BROWSER_MEDIA_PLATFORM_LINUX_CAMERA_CAPTURE_LINUX_H_

#include <string>
#include <vector>
#include <linux/videodev2.h>

namespace browser {

class CameraCaptureLinux {
public:
    CameraCaptureLinux();
    ~CameraCaptureLinux();
    
    // Enumerate video capture devices
    std::vector<MediaDeviceInfo> EnumerateDevices();
    
    // Open device
    bool OpenDevice(const std::string& device_path);
    
    // Start capturing
    bool StartCapture();
    
    // Stop capturing
    void StopCapture();
    
    // Close device
    void CloseDevice();
    
    // Get frame
    bool GetFrame(void** data, size_t* size);
    
    // Set capture format
    bool SetCaptureFormat(int width, int height, uint32_t pixel_format);

private:
    int fd_;
    bool is_capturing_;
    
    struct Buffer {
        void* start;
        size_t length;
    };
    
    std::vector<Buffer> buffers_;
    
    // Helper methods
    bool InitializeBuffers();
    void CleanupBuffers();
    bool QueryCapabilities(v4l2_capability& cap);
};

} // namespace browser

#endif // BROWSER_MEDIA_PLATFORM_LINUX_CAMERA_CAPTURE_LINUX_H_
File: src/browser/media/platform/linux/camera_capture_linux.cpp
C++

#include "camera_capture_linux.h"
#include <fcntl.h>
#include <unistd.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <dirent.h>
#include <cstring>
#include "common/logging.h"

namespace browser {

CameraCaptureLinux::CameraCaptureLinux()
    : fd_(-1), is_capturing_(false) {
}

CameraCaptureLinux::~CameraCaptureLinux() {
    CloseDevice();
}

std::vector<MediaDeviceInfo> CameraCaptureLinux::EnumerateDevices() {
    std::vector<MediaDeviceInfo> devices;
    
    // Scan /dev/video* devices
    DIR* dir = opendir("/dev");
    if (!dir) {
        LOG(ERROR) << "Failed to open /dev directory";
        return devices;
    }
    
    struct dirent* entry;
    while ((entry = readdir(dir)) != nullptr) {
        if (strncmp(entry->d_name, "video", 5) == 0) {
            std::string device_path = "/dev/" + std::string(entry->d_name);
            
            // Try to open device to get capabilities
            int fd = open(device_path.c_str(), O_RDWR);
            if (fd < 0) {
                continue;
            }
            
            v4l2_capability cap;
            if (ioctl(fd, VIDIOC_QUERYCAP, &cap) == 0) {
                // Check if it's a video capture device
                if (cap.capabilities & V4L2_CAP_VIDEO_CAPTURE) {
                    MediaDeviceInfo info;
                    info.device_id = device_path;
                    info.kind = MediaDeviceKind::VIDEO_INPUT;
                    info.label = reinterpret_cast<const char*>(cap.card);
                    info.group_id = device_path;
                    
                    devices.push_back(info);
                }
            }
            
            close(fd);
        }
    }
    
    closedir(dir);
    return devices;
}

bool CameraCaptureLinux::OpenDevice(const std::string& device_path) {
    if (fd_ >= 0) {
        LOG(WARNING) << "Device already open";
        return false;
    }
    
    fd_ = open(device_path.c_str(), O_RDWR);
    if (fd_ < 0) {
        LOG(ERROR) << "Failed to open device: " << device_path;
        return false;
    }
    
    // Query capabilities
    v4l2_capability cap;
    if (!QueryCapabilities(cap)) {
        close(fd_);
        fd_ = -1;
        return false;
    }
    
    // Check if device supports streaming
    if (!(cap.capabilities & V4L2_CAP_STREAMING)) {
        LOG(ERROR) << "Device does not support streaming";
        close(fd_);
        fd_ = -1;
        return false;
    }
    
    return true;
}

bool CameraCaptureLinux::QueryCapabilities(v4l2_capability& cap) {
    if (ioctl(fd_, VIDIOC_QUERYCAP, &cap) < 0) {
        LOG(ERROR) << "Failed to query capabilities";
        return false;
    }
    return true;
}

bool CameraCaptureLinux::SetCaptureFormat(
    int width, 
    int height, 
    uint32_t pixel_format) {
    
    if (fd_ < 0) {
        return false;
    }
    
    v4l2_format fmt;
    memset(&fmt, 0, sizeof(fmt));
    fmt.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    fmt.fmt.pix.width = width;
    fmt.fmt.pix.height = height;
    fmt.fmt.pix.pixelformat = pixel_format;
    fmt.fmt.pix.field = V4L2_FIELD_INTERLACED;
    
    if (ioctl(fd_, VIDIOC_S_FMT, &fmt) < 0) {
        LOG(ERROR) << "Failed to set format";
        return false;
    }
    
    return true;
}

bool CameraCaptureLinux::InitializeBuffers() {
    v4l2_requestbuffers req;
    memset(&req, 0, sizeof(req));
    req.count = 4;
    req.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    req.memory = V4L2_MEMORY_MMAP;
    
    if (ioctl(fd_, VIDIOC_REQBUFS, &req) < 0) {
        LOG(ERROR) << "Failed to request buffers";
        return false;
    }
    
    buffers_.resize(req.count);
    
    for (uint32_t i = 0; i < req.count; ++i) {
        v4l2_buffer buf;
        memset(&buf, 0, sizeof(buf));
        buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        buf.memory = V4L2_MEMORY_MMAP;
        buf.index = i;
        
        if (ioctl(fd_, VIDIOC_QUERYBUF, &buf) < 0) {
            LOG(ERROR) << "Failed to query buffer";
            return false;
        }
        
        buffers_[i].length = buf.length;
        buffers_[i].start = mmap(
            nullptr,
            buf.length,
            PROT_READ | PROT_WRITE,
            MAP_SHARED,
            fd_,
            buf.m.offset);
        
        if (buffers_[i].start == MAP_FAILED) {
            LOG(ERROR) << "Failed to mmap buffer";
            return false;
        }
    }
    
    return true;
}

void CameraCaptureLinux::CleanupBuffers() {
    for (auto& buffer : buffers_) {
        if (buffer.start != MAP_FAILED) {
            munmap(buffer.start, buffer.length);
        }
    }
    buffers_.clear();
}

bool CameraCaptureLinux::StartCapture() {
    if (fd_ < 0 || is_capturing_) {
        return false;
    }
    
    if (!InitializeBuffers()) {
        return false;
    }
    
    // Queue all buffers
    for (size_t i = 0; i < buffers_.size(); ++i) {
        v4l2_buffer buf;
        memset(&buf, 0, sizeof(buf));
        buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
        buf.memory = V4L2_MEMORY_MMAP;
        buf.index = i;
        
        if (ioctl(fd_, VIDIOC_QBUF, &buf) < 0) {
            LOG(ERROR) << "Failed to queue buffer";
            return false;
        }
    }
    
    // Start streaming
    v4l2_buf_type type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    if (ioctl(fd_, VIDIOC_STREAMON, &type) < 0) {
        LOG(ERROR) << "Failed to start streaming";
        return false;
    }
    
    is_capturing_ = true;
    return true;
}

void CameraCaptureLinux::StopCapture() {
    if (!is_capturing_) {
        return;
    }
    
    v4l2_buf_type type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    ioctl(fd_, VIDIOC_STREAMOFF, &type);
    
    CleanupBuffers();
    is_capturing_ = false;
}

void CameraCaptureLinux::CloseDevice() {
    StopCapture();
    
    if (fd_ >= 0) {
        close(fd_);
        fd_ = -1;
    }
}

bool CameraCaptureLinux::GetFrame(void** data, size_t* size) {
    if (!is_capturing_) {
        return false;
    }
    
    v4l2_buffer buf;
    memset(&buf, 0, sizeof(buf));
    buf.type = V4L2_BUF_TYPE_VIDEO_CAPTURE;
    buf.memory = V4L2_MEMORY_MMAP;
    
    // Dequeue buffer
    if (ioctl(fd_, VIDIOC_DQBUF, &buf) < 0) {
        LOG(ERROR) << "Failed to dequeue buffer";
        return false;
    }
    
    *data = buffers_[buf.index].start;
    *size = buf.bytesused;
    
    // Requeue buffer
    if (ioctl(fd_, VIDIOC_QBUF, &buf) < 0) {
        LOG(ERROR) << "Failed to requeue buffer";
        return false;
    }
    
    return true;
}

} // namespace browser
5.3 macOS Implementation
File: src/browser/media/platform/mac/camera_capture_mac.h
C++

#ifndef BROWSER_MEDIA_PLATFORM_MAC_CAMERA_CAPTURE_MAC_H_
#define BROWSER_MEDIA_PLATFORM_MAC_CAMERA_CAPTURE_MAC_H_

#include <string>
#include <vector>
#include "common/media_stream_types.h"

#ifdef __OBJC__
@class AVCaptureDevice;
@class AVCaptureSession;
@class AVCaptureDeviceInput;
@class AVCaptureVideoDataOutput;
@class CaptureDelegate;
#else
typedef struct objc_object AVCaptureDevice;
typedef struct objc_object AVCaptureSession;
typedef struct objc_object AVCaptureDeviceInput;
typedef struct objc_object AVCaptureVideoDataOutput;
typedef struct objc_object CaptureDelegate;
#endif

namespace browser {

class CameraCaptureMac {
public:
    CameraCaptureMac();
    ~CameraCaptureMac();
    
    // Enumerate devices
    std::vector<MediaDeviceInfo> EnumerateDevices();
    
    // Open device
    bool OpenDevice(const std::string& device_id);
    
    // Start capture
    bool StartCapture();
    
    // Stop capture
    void StopCapture();
    
    // Close device
    void CloseDevice();
    
    // Get frame (called from delegate)
    void OnFrameReceived(void* data, size_t size);

private:
    AVCaptureDevice* device_;
    AVCaptureSession* session_;
    AVCaptureDeviceInput* input_;
    AVCaptureVideoDataOutput* output_;
    CaptureDelegate* delegate_;
    
    bool is_capturing_;
};

} // namespace browser

#endif // BROWSER_MEDIA_PLATFORM_MAC_CAMERA_CAPTURE_MAC_H_
File: src/browser/media/platform/mac/camera_capture_mac.mm
Objective-C

#import "camera_capture_mac.h"
#import <AVFoundation/AVFoundation.h>
#include "common/logging.h"

@interface CaptureDelegate : NSObject <AVCaptureVideoDataOutputSampleBufferDelegate>
@property (nonatomic, assign) browser::CameraCaptureMac* owner;
@end

@implementation CaptureDelegate

- (void)captureOutput:(AVCaptureOutput*)output
    didOutputSampleBuffer:(CMSampleBufferRef)sampleBuffer
    fromConnection:(AVCaptureConnection*)connection {
    
    if (!self.owner) {
        return;
    }
    
    CVImageBufferRef imageBuffer = CMSampleBufferGetImageBuffer(sampleBuffer);
    if (!imageBuffer) {
        return;
    }
    
    CVPixelBufferLockBaseAddress(imageBuffer, kCVPixelBufferLock_ReadOnly);
    
    void* baseAddress = CVPixelBufferGetBaseAddress(imageBuffer);
    size_t size = CVPixelBufferGetDataSize(imageBuffer);
    
    self.owner->OnFrameReceived(baseAddress, size);
    
    CVPixelBufferUnlockBaseAddress(imageBuffer, kCVPixelBufferLock_ReadOnly);
}

@end

namespace browser {

CameraCaptureMac::CameraCaptureMac()
    : device_(nil),
      session_(nil),
      input_(nil),
      output_(nil),
      delegate_(nil),
      is_capturing_(false) {
}

CameraCaptureMac::~CameraCaptureMac() {
    CloseDevice();
}

std::vector<MediaDeviceInfo> CameraCaptureMac::EnumerateDevices() {
    std::vector<MediaDeviceInfo> devices;
    
    NSArray<AVCaptureDevice*>* avDevices = 
        [AVCaptureDevice devicesWithMediaType:AVMediaTypeVideo];
    
    for (AVCaptureDevice* device in avDevices) {
        MediaDeviceInfo info;
        info.device_id = [[device uniqueID] UTF8String];
        info.label = [[device localizedName] UTF8String];
        info.kind = MediaDeviceKind::VIDEO_INPUT;
        info.group_id = info.device_id;
        
        devices.push_back(info);
    }
    
    return devices;
}

bool CameraCaptureMac::OpenDevice(const std::string& device_id) {
    NSString* deviceID = [NSString stringWithUTF8String:device_id.c_str()];
    device_ = [AVCaptureDevice deviceWithUniqueID:deviceID];
    
    if (!device_) {
        LOG(ERROR) << "Failed to find device: " << device_id;
        return false;
    }
    
    NSError* error = nil;
    input_ = [AVCaptureDeviceInput deviceInputWithDevice:device_ error:&error];
    
    if (error) {
        LOG(ERROR) << "Failed to create device input: " 
                   << [[error localizedDescription] UTF8String];
        return false;
    }
    
    session_ = [[AVCaptureSession alloc] init];
    [session_ beginConfiguration];
    
    if ([session_ canAddInput:input_]) {
        [session_ addInput:input_];
    } else {
        LOG(ERROR) << "Cannot add input to session";
        return false;
    }
    
    output_ = [[AVCaptureVideoDataOutput alloc] init];
    output_.videoSettings = @{
        (NSString*)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_32BGRA)
    };
    
    dispatch_queue_t queue = dispatch_queue_create("camera.capture", NULL);
    delegate_ = [[CaptureDelegate alloc] init];
    delegate_.owner = this;
    [output_ setSampleBufferDelegate:delegate_ queue:queue];
    
    if ([session_ canAddOutput:output_]) {
        [session_ addOutput:output_];
    } else {
        LOG(ERROR) << "Cannot add output to session";
        return false;
    }
    
    [session_ commitConfiguration];
    
    return true;
}

bool CameraCaptureMac::StartCapture() {
    if (!session_ || is_capturing_) {
        return false;
    }
    
    [session_ startRunning];
    is_capturing_ = true;
    
    return true;
}

void CameraCaptureMac::StopCapture() {
    if (!is_capturing_) {
        return;
    }
    
    [session_ stopRunning];
    is_capturing_ = false;
}

void CameraCaptureMac::CloseDevice() {
    StopCapture();
    
    if (session_) {
        [session_ release];
        session_ = nil;
    }
    
    if (input_) {
        [input_ release];
        input_ = nil;
    }
    
    if (output_) {
        [output_ release];
        output_ = nil;
    }
    
    if (delegate_) {
        [delegate_ release];
        delegate_ = nil;
    }
    
    device_ = nil;
}

void CameraCaptureMac::OnFrameReceived(void* data, size_t size) {
    // Process frame data
    // This will be called from the capture delegate
}

} // namespace browser
6. JavaScript API Implementation
6.1 Navigator MediaDevices Binding
File: src/renderer/media/navigator_media_devices.h
C++

#ifndef RENDERER_MEDIA_NAVIGATOR_MEDIA_DEVICES_H_
#define RENDERER_MEDIA_NAVIGATOR_MEDIA_DEVICES_H_

#include <v8.h>
#include <string>
#include <memory>
#include "common/media_stream_types.h"

namespace renderer {

class NavigatorMediaDevices {
public:
    static void Install(v8::Local<v8::Object> navigator);
    
    // JavaScript API methods
    static void GetUserMedia(const v8::FunctionCallbackInfo<v8::Value>& args);
    static void EnumerateDevices(const v8::FunctionCallbackInfo<v8::Value>& args);
    static void GetSupportedConstraints(const v8::FunctionCallbackInfo<v8::Value>& args);

private:
    static void OnGetUserMediaResponse(
        v8::Isolate* isolate,
        v8::Local<v8::Promise::Resolver> resolver,
        bool success,
        const std::string& stream_id,
        const std::string& error);
    
    static void OnEnumerateDevicesResponse(
        v8::Isolate* isolate,
        v8::Local<v8::Promise::Resolver> resolver,
        const std::vector<browser::MediaDeviceInfo>& devices);
};

} // namespace renderer

#endif // RENDERER_MEDIA_NAVIGATOR_MEDIA_DEVICES_H_
File: src/renderer/media/navigator_media_devices.cpp
C++

#include "navigator_media_devices.h"
#include "renderer/bindings/v8_helpers.h"
#include "renderer/ipc/renderer_ipc.h"
#include "common/logging.h"

namespace renderer {

void NavigatorMediaDevices::Install(v8::Local<v8::Object> navigator) {
    v8::Isolate* isolate = v8::Isolate::GetCurrent();
    v8::HandleScope handle_scope(isolate);
    
    v8::Local<v8::Context> context = isolate->GetCurrentContext();
    
    // Create mediaDevices object
    v8::Local<v8::Object> media_devices = v8::Object::New(isolate);
    
    // Add getUserMedia method
    v8::Local<v8::FunctionTemplate> get_user_media_template =
        v8::FunctionTemplate::New(isolate, GetUserMedia);
    media_devices->Set(
        context,
        v8::String::NewFromUtf8(isolate, "getUserMedia").ToLocalChecked(),
        get_user_media_template->GetFunction(context).ToLocalChecked()
    ).Check();
    
    // Add enumerateDevices method
    v8::Local<v8::FunctionTemplate> enumerate_devices_template =
        v8::FunctionTemplate::New(isolate, EnumerateDevices);
    media_devices->Set(
        context,
        v8::String::NewFromUtf8(isolate, "enumerateDevices").ToLocalChecked(),
        enumerate_devices_template->GetFunction(context).ToLocalChecked()
    ).Check();
    
    // Add getSupportedConstraints method
    v8::Local<v8::FunctionTemplate> supported_constraints_template =
        v8::FunctionTemplate::New(isolate, GetSupportedConstraints);
    media_devices->Set(
        context,
        v8::String::NewFromUtf8(isolate, "getSupportedConstraints").ToLocalChecked(),
        supported_constraints_template->GetFunction(context).ToLocalChecked()
    ).Check();
    
    // Attach mediaDevices to navigator
    navigator->Set(
        context,
        v8::String::NewFromUtf8(isolate, "mediaDevices").ToLocalChecked(),
        media_devices
    ).Check();
}

void NavigatorMediaDevices::GetUserMedia(
    const v8::FunctionCallbackInfo<v8::Value>& args) {
    
    v8::Isolate* isolate = args.GetIsolate();
    v8::HandleScope handle_scope(isolate);
    v8::Local<v8::Context> context = isolate->GetCurrentContext();
    
    // Create promise
    v8::Local<v8::Promise::Resolver> resolver =
        v8::Promise::Resolver::New(context).ToLocalChecked();
    
    // Check arguments
    if (args.Length() < 1 || !args[0]->IsObject()) {
        v8::Local<v8::String> error = v8::String::NewFromUtf8(
            isolate, "First argument must be a constraints object").ToLocalChecked();
        resolver->Reject(context, error).Check();
        args.GetReturnValue().Set(resolver->GetPromise());
        return;
    }
    
    // Parse constraints
    v8::Local<v8::Object> constraints_obj = args[0].As<v8::Object>();
    
    browser::MediaStreamConstraints constraints;
    
    // Parse audio constraint
    v8::Local<v8::Value> audio_value;
    if (constraints_obj->Get(context, 
        v8::String::NewFromUtf8(isolate, "audio").ToLocalChecked())
        .ToLocal(&audio_value)) {
        constraints.audio = audio_value->BooleanValue(isolate);
    }
    
    // Parse video constraint
    v8::Local<v8::Value> video_value;
    if (constraints_obj->Get(context, 
        v8::String::NewFromUtf8(isolate, "video").ToLocalChecked())
        .ToLocal(&video_value)) {
        constraints.video = video_value->BooleanValue(isolate);
    }
    
    // TODO: Parse detailed constraints (width, height, frameRate, etc.)
    
    // Get current origin
    std::string origin = "https://example.com"; // TODO: Get from frame
    
    // Send IPC message to browser process
    RendererIPC::SendMessage("REQUEST_MEDIA_DEVICES", [=](const IPC::Message& msg) {
        bool success = msg.GetBool("success");
        std::string stream_id = msg.GetString("stream_id");
        std::string error = msg.GetString("error");
        
        OnGetUserMediaResponse(isolate, resolver, success, stream_id, error);
    }, {
        {"origin", origin},
        {"audio", constraints.audio},
        {"video", constraints.video}
    });
    
    args.GetReturnValue().Set(resolver->GetPromise());
}

void NavigatorMediaDevices::OnGetUserMediaResponse(
    v8::Isolate* isolate,
    v8::Local<v8::Promise::Resolver> resolver,
    bool success,
    const std::string& stream_id,
    const std::string& error) {
    
    v8::HandleScope handle_scope(isolate);
    v8::Local<v8::Context> context = isolate->GetCurrentContext();
    
    if (success) {
        // Create MediaStream object
        v8::Local<v8::Object> stream = v8::Object::New(isolate);
        
        // Set stream ID
        stream->Set(
            context,
            v8::String::NewFromUtf8(isolate, "id").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, stream_id.c_str()).ToLocalChecked()
        ).Check();
        
        // Set active property
        stream->Set(
            context,
            v8::String::NewFromUtf8(isolate, "active").ToLocalChecked(),
            v8::Boolean::New(isolate, true)
        ).Check();
        
        // TODO: Add getTracks(), getAudioTracks(), getVideoTracks() methods
        
        resolver->Resolve(context, stream).Check();
    } else {
        // Create error object
        v8::Local<v8::Object> error_obj = v8::Object::New(isolate);
        error_obj->Set(
            context,
            v8::String::NewFromUtf8(isolate, "name").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, "NotAllowedError").ToLocalChecked()
        ).Check();
        error_obj->Set(
            context,
            v8::String::NewFromUtf8(isolate, "message").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, error.c_str()).ToLocalChecked()
        ).Check();
        
        resolver->Reject(context, error_obj).Check();
    }
}

void NavigatorMediaDevices::EnumerateDevices(
    const v8::FunctionCallbackInfo<v8::Value>& args) {
    
    v8::Isolate* isolate = args.GetIsolate();
    v8::HandleScope handle_scope(isolate);
    v8::Local<v8::Context> context = isolate->GetCurrentContext();
    
    // Create promise
    v8::Local<v8::Promise::Resolver> resolver =
        v8::Promise::Resolver::New(context).ToLocalChecked();
    
    // Send IPC message
    RendererIPC::SendMessage("ENUMERATE_DEVICES", [=](const IPC::Message& msg) {
        std::vector<browser::MediaDeviceInfo> devices = 
            msg.GetVector<browser::MediaDeviceInfo>("devices");
        
        OnEnumerateDevicesResponse(isolate, resolver, devices);
    });
    
    args.GetReturnValue().Set(resolver->GetPromise());
}

void NavigatorMediaDevices::OnEnumerateDevicesResponse(
    v8::Isolate* isolate,
    v8::Local<v8::Promise::Resolver> resolver,
    const std::vector<browser::MediaDeviceInfo>& devices) {
    
    v8::HandleScope handle_scope(isolate);
    v8::Local<v8::Context> context = isolate->GetCurrentContext();
    
    // Create JavaScript array
    v8::Local<v8::Array> devices_array = v8::Array::New(isolate, devices.size());
    
    for (size_t i = 0; i < devices.size(); ++i) {
        const auto& device = devices[i];
        
        v8::Local<v8::Object> device_obj = v8::Object::New(isolate);
        
        device_obj->Set(
            context,
            v8::String::NewFromUtf8(isolate, "deviceId").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, device.device_id.c_str()).ToLocalChecked()
        ).Check();
        
        device_obj->Set(
            context,
            v8::String::NewFromUtf8(isolate, "kind").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, device.KindAsString().c_str()).ToLocalChecked()
        ).Check();
        
        device_obj->Set(
            context,
            v8::String::NewFromUtf8(isolate, "label").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, device.label.c_str()).ToLocalChecked()
        ).Check();
        
        device_obj->Set(
            context,
            v8::String::NewFromUtf8(isolate, "groupId").ToLocalChecked(),
            v8::String::NewFromUtf8(isolate, device.group_id.c_str()).ToLocalChecked()
        ).Check();
        
        devices_array->Set(context, i, device_obj).Check();
    }
    
    resolver->Resolve(context, devices_array).Check();
}

void NavigatorMediaDevices::GetSupportedConstraints(
    const v8::FunctionCallbackInfo<v8::Value>& args) {
    
    v8::Isolate* isolate = args.GetIsolate();
    v8::HandleScope handle_scope(isolate);
    v8::Local<v8::Context> context = isolate->GetCurrentContext();
    
    v8::Local<v8::Object> constraints = v8::Object::New(isolate);
    
    // Set supported constraints
    const char* supported[] = {
        "deviceId", "groupId", "width", "height", "aspectRatio",
        "frameRate", "facingMode", "volume", "sampleRate", "sampleSize",
        "echoCancellation", "autoGainControl", "noiseSuppression",
        "latency", "channelCount"
    };
    
    for (const char* constraint : supported) {
        constraints->Set(
            context,
            v8::String::NewFromUtf8(isolate, constraint).ToLocalChecked(),
            v8::Boolean::New(isolate, true)
        ).Check();
    }
    
    args.GetReturnValue().Set(constraints);
}

} // namespace renderer
7. IPC Communication
7.1 IPC Messages
File: src/browser/ipc/media_device_messages.h
C++

#ifndef BROWSER_IPC_MEDIA_DEVICE_MESSAGES_H_
#define BROWSER_IPC_MEDIA_DEVICE_MESSAGES_H_

#include "common/ipc/ipc_message.h"
#include "common/media_stream_types.h"

namespace browser {

// Renderer → Browser: Request media devices
struct RequestMediaDevicesMessage : public IPC::Message {
    static constexpr const char* kType = "REQUEST_MEDIA_DEVICES";
    
    std::string origin;
    bool audio;
    bool video;
    browser::MediaStreamConstraints constraints;
};

// Browser → Renderer: Media devices response
struct MediaDevicesResponseMessage : public IPC::Message {
    static constexpr const char* kType = "MEDIA_DEVICES_RESPONSE";
    
    bool success;
    std::string stream_id;
    std::string error_message;
};

// Renderer → Browser: Enumerate devices
struct EnumerateDevicesMessage : public IPC::Message {
    static constexpr const char* kType = "ENUMERATE_DEVICES";
    
    std::string origin;
};

// Browser → Renderer: Enumerate devices response
struct EnumerateDevicesResponseMessage : public IPC::Message {
    static constexpr const char* kType = "ENUMERATE_DEVICES_RESPONSE";
    
    std::vector<browser::MediaDeviceInfo> devices;
};

// Renderer → Browser: Close media stream
struct CloseMediaStreamMessage : public IPC::Message {
    static constexpr const char* kType = "CLOSE_MEDIA_STREAM";
    
    std::string stream_id;
};

} // namespace browser

#endif // BROWSER_IPC_MEDIA_DEVICE_MESSAGES_H_
7.2 Message Handlers
File: src/browser/ipc/message_handlers.cpp
C++

#include "message_handlers.h"
#include "media_device_messages.h"
#include "browser/media/media_device_manager.h"
#include "browser/permissions/permission_manager.h"
#include "common/logging.h"

namespace browser {

class MediaDeviceMessageHandler {
public:
    MediaDeviceMessageHandler(
        MediaDeviceManager* device_manager,
        PermissionManager* permission_manager)
        : device_manager_(device_manager),
          permission_manager_(permission_manager) {
    }
    
    void HandleRequestMediaDevices(const RequestMediaDevicesMessage& msg) {
        LOG(INFO) << "Media device request from: " << msg.origin;
        
        // Determine required permissions
        std::vector<PermissionType> required_permissions;
        if (msg.audio) {
            required_permissions.push_back(PermissionType::MICROPHONE);
        }
        if (msg.video) {
            required_permissions.push_back(PermissionType::CAMERA);
        }
        
        // Check/request permissions
        permission_manager_->RequestPermissions(
            msg.origin,
            required_permissions,
            true, // user_gesture
            [this, msg](const std::vector<PermissionStatus>& statuses) {
                this->OnPermissionsResult(msg, statuses);
            });
    }
    
    void OnPermissionsResult(
        const RequestMediaDevicesMessage& msg,
        const std::vector<PermissionStatus>& statuses) {
        
        // Check if all permissions granted
        bool all_granted = std::all_of(
            statuses.begin(), statuses.end(),
            [](PermissionStatus status) {
                return status == PermissionStatus::GRANTED;
            });
        
        if (!all_granted) {
            SendErrorResponse("Permission denied");
            return;
        }
        
        // Open media stream
        device_manager_->OpenMediaStream(
            msg.origin,
            msg.constraints,
            [this](bool success, const std::string& stream_id, 
                   const std::string& error) {
                this->OnMediaStreamOpened(success, stream_id, error);
            });
    }
    
    void OnMediaStreamOpened(
        bool success,
        const std::string& stream_id,
        const std::string& error) {
        
        MediaDevicesResponseMessage response;
        response.success = success;
        response.stream_id = stream_id;
        response.error_message = error;
        
        // Send to renderer
        SendIPCMessage(response);
    }
    
    void HandleEnumerateDevices(const EnumerateDevicesMessage& msg) {
        // Check if permissions granted (affects labels)
        bool has_camera_permission = 
            permission_manager_->CheckPermission(
                msg.origin, PermissionType::CAMERA) == 
            PermissionStatus::GRANTED;
        
        bool has_mic_permission = 
            permission_manager_->CheckPermission(
                msg.origin, PermissionType::MICROPHONE) == 
            PermissionStatus::GRANTED;
        
        bool permissions_granted = has_camera_permission || has_mic_permission;
        
        device_manager_->EnumerateDevices(
            permissions_granted,
            [this](const std::vector<MediaDeviceInfo>& devices) {
                this->OnDevicesEnumerated(devices);
            });
    }
    
    void OnDevicesEnumerated(const std::vector<MediaDeviceInfo>& devices) {
        EnumerateDevicesResponseMessage response;
        response.devices = devices;
        
        SendIPCMessage(response);
    }
    
    void HandleCloseMediaStream(const CloseMediaStreamMessage& msg) {
        device_manager_->CloseMediaStream(msg.stream_id);
    }
    
private:
    MediaDeviceManager* device_manager_;
    PermissionManager* permission_manager_;
    
    void SendErrorResponse(const std::string& error) {
        MediaDevicesResponseMessage response;
        response.success = false;
        response.error_message = error;
        SendIPCMessage(response);
    }
    
    template<typename T>
    void SendIPCMessage(const T& message) {
        // TODO: Implement IPC sending
    }
};

} // namespace browser
8. UI Components
8.1 Permission Dialog
File: src/browser/ui/permission_dialog.h
C++

#ifndef BROWSER_UI_PERMISSION_DIALOG_H_
#define BROWSER_UI_PERMISSION_DIALOG_H_

#include <string>
#include <vector>
#include <functional>
#include "common/permission_types.h"

namespace browser {

struct PermissionDialogResult {
    bool allowed;
    bool remember;
};

class PermissionDialog {
public:
    using Callback = std::function<void(const PermissionDialogResult&)>;
    
    PermissionDialog();
    ~PermissionDialog();
    
    void SetOrigin(const std::string& origin);
    void SetPermissionTypes(const std::vector<PermissionType>& types);
    void SetCallback(Callback callback);
    
    void Show();
    void Close();

private:
    std::string origin_;
    std::vector<PermissionType> permission_types_;
    Callback callback_;
    
    void* native_dialog_; // Platform-specific dialog handle
    
    void OnAllow(bool remember);
    void OnDeny(bool remember);
    
    std::string GetDialogMessage();
};

} // namespace browser

#endif // BROWSER_UI_PERMISSION_DIALOG_H_
File: src/browser/ui/permission_dialog.cpp
C++

#include "permission_dialog.h"
#include "common/logging.h"

namespace browser {

PermissionDialog::PermissionDialog() : native_dialog_(nullptr) {
}

PermissionDialog::~PermissionDialog() {
    Close();
}

void PermissionDialog::SetOrigin(const std::string& origin) {
    origin_ = origin;
}

void PermissionDialog::SetPermissionTypes(
    const std::vector<PermissionType>& types) {
    permission_types_ = types;
}

void PermissionDialog::SetCallback(Callback callback) {
    callback_ = callback;
}

std::string PermissionDialog::GetDialogMessage() {
    std::string message = origin_ + " wants to:\n\n";
    
    for (const auto& type : permission_types_) {
        switch (type) {
            case PermissionType::CAMERA:
                message += "• Use your camera\n";
                break;
            case PermissionType::MICROPHONE:
                message += "• Use your microphone\n";
                break;
            case PermissionType::GEOLOCATION:
                message += "• Know your location\n";
                break;
            default:
                break;
        }
    }
    
    return message;
}

void PermissionDialog::Show() {
    // Platform-specific implementation
    // This is a simplified cross-platform version
    
#ifdef _WIN32
    ShowWindows();
#elif defined(__APPLE__)
    ShowMac();
#elif defined(__linux__)
    ShowLinux();
#endif
}

void PermissionDialog::Close() {
    if (native_dialog_) {
        // Close platform-specific dialog
        native_dialog_ = nullptr;
    }
}

void PermissionDialog::OnAllow(bool remember) {
    if (callback_) {
        PermissionDialogResult result;
        result.allowed = true;
        result.remember = remember;
        callback_(result);
    }
    Close();
}

void PermissionDialog::OnDeny(bool remember) {
    if (callback_) {
        PermissionDialogResult result;
        result.allowed = false;
        result.remember = remember;
        callback_(result);
    }
    Close();
}

// Platform-specific implementations would go here

} // namespace browser
8.2 Media Indicator
File: src/browser/ui/media_indicator.h
C++

#ifndef BROWSER_UI_MEDIA_INDICATOR_H_
#define BROWSER_UI_MEDIA_INDICATOR_H_

#include <string>

namespace browser {

enum class MediaIndicatorType {
    NONE,
    CAMERA,
    MICROPHONE,
    CAMERA_AND_MICROPHONE,
    SCREEN_CAPTURE
};

class MediaIndicator {
public:
    MediaIndicator();
    ~MediaIndicator();
    
    void Show(MediaIndicatorType type, const std::string& origin);
    void Hide();
    void Update(MediaIndicatorType type);
    
    bool IsVisible() const { return visible_; }
    MediaIndicatorType GetType() const { return type_; }

private:
    bool visible_;
    MediaIndicatorType type_;
    std::string origin_;
    
    void UpdateIcon();
    void UpdateTooltip();
};

} // namespace browser

#endif // BROWSER_UI_MEDIA_INDICATOR_H_
9. Database Schema
SQL Schema for Permissions
SQL

-- File: resources/permissions_schema.sql

CREATE TABLE IF NOT EXISTS permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    origin TEXT NOT NULL,
    permission_type TEXT NOT NULL,
    status INTEGER NOT NULL,
    granted_timestamp INTEGER NOT NULL,
    expiry_timestamp INTEGER,
    user_gesture BOOLEAN DEFAULT 1,
    UNIQUE(origin, permission_type)
);

CREATE INDEX IF NOT EXISTS idx_origin 
ON permissions(origin);

CREATE INDEX IF NOT EXISTS idx_permission_type 
ON permissions(permission_type);

CREATE INDEX IF NOT EXISTS idx_expiry 
ON permissions(expiry_timestamp);

CREATE TABLE IF NOT EXISTS permission_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL
);

INSERT OR IGNORE INTO permission_settings (key, value) 
VALUES ('schema_version', '1');
10. Security Implementation
10.1 Security Checks
C++

// File: src/browser/security/media_security_checker.h

#ifndef BROWSER_SECURITY_MEDIA_SECURITY_CHECKER_H_
#define BROWSER_SECURITY_MEDIA_SECURITY_CHECKER_H_

#include <string>

namespace browser {

class MediaSecurityChecker {
public:
    // Check if origin can request media
    static bool CanRequestMedia(const std::string& origin);
    
    // Check if HTTPS required
    static bool RequiresHTTPS(const std::string& origin);
    
    // Check if user gesture is present
    static bool HasUserGesture();
    
    // Check if in secure context
    static bool IsSecureContext(const std::string& origin);
    
    // Validate origin format
    static bool IsValidOrigin(const std::string& origin);
};

} // namespace browser

#endif
C++

// File: src/browser/security/media_security_checker.cpp

#include "media_security_checker.h"
#include <algorithm>

namespace browser {

bool MediaSecurityChecker::CanRequestMedia(const std::string& origin) {
    if (!IsValidOrigin(origin)) {
        return false;
    }
    
    if (!IsSecureContext(origin)) {
        return false;
    }
    
    if (RequiresHTTPS(origin)) {
        return origin.find("https://") == 0;
    }
    
    return true;
}

bool MediaSecurityChecker::RequiresHTTPS(const std::string& origin) {
    // Localhost and 127.0.0.1 are exempt
    if (origin.find("http://localhost") == 0 ||
        origin.find("http://127.0.0.1") == 0 ||
        origin.find("http://[::1]") == 0) {
        return false;
    }
    
    return true;
}

bool MediaSecurityChecker::HasUserGesture() {
    // TODO: Implement user gesture detection
    // Check if current call stack originated from user interaction
    return true;
}

bool MediaSecurityChecker::IsSecureContext(const std::string& origin) {
    if (origin.find("https://") == 0) {
        return true;
    }
    
    // Localhost is secure
    if (origin.find("http://localhost") == 0 ||
        origin.find("http://127.0.0.1") == 0 ||
        origin.find("http://[::1]") == 0) {
        return true;
    }
    
    return false;
}

bool MediaSecurityChecker::IsValidOrigin(const std::string& origin) {
    return origin.find("http://") == 0 || origin.find("https://") == 0;
}

} // namespace browser
11. Testing Strategy
11.1 Unit Tests
C++

// File: tests/permission_manager_test.cpp

#include <gtest/gtest.h>
#include "browser/permissions/permission_manager.h"

namespace browser {
namespace {

class PermissionManagerTest : public ::testing::Test {
protected:
    void SetUp() override {
        manager_ = std::make_unique<PermissionManager>();
        ASSERT_TRUE(manager_->Initialize());
    }
    
    void TearDown() override {
        manager_->ResetAllPermissions();
    }
    
    std::unique_ptr<PermissionManager> manager_;
};

TEST_F(PermissionManagerTest, DefaultPermissionIsNotSet) {
    auto status = manager_->CheckPermission(
        "https://example.com",
        PermissionType::CAMERA);
    
    EXPECT_EQ(status, PermissionStatus::NOT_SET);
}

TEST_F(PermissionManagerTest, GrantPermission) {
    manager_->SetPermission(
        "https://example.com",
        PermissionType::CAMERA,
        PermissionStatus::GRANTED);
    
    auto status = manager_->CheckPermission(
        "https://example.com",
        PermissionType::CAMERA);
    
    EXPECT_EQ(status, PermissionStatus::GRANTED);
}

TEST_F(PermissionManagerTest, DenyPermission) {
    manager_->SetPermission(
        "https://example.com",
        PermissionType::MICROPHONE,
        PermissionStatus::DENIED);
    
    auto status = manager_->CheckPermission(
        "https://example.com",
        PermissionType::MICROPHONE);
    
    EXPECT_EQ(status, PermissionStatus::DENIED);
}

TEST_F(PermissionManagerTest, RevokePermission) {
    manager_->SetPermission(
        "https://example.com",
        PermissionType::CAMERA,
        PermissionStatus::GRANTED);
    
    manager_->RevokePermission(
        "https://example.com",
        PermissionType::CAMERA);
    
    auto status = manager_->CheckPermission(
        "https://example.com",
        PermissionType::CAMERA);
    
    EXPECT_EQ(status, PermissionStatus::NOT_SET);
}

TEST_F(PermissionManagerTest, HTTPSRequired) {
    bool callback_called = false;
    
    manager_->RequestPermission(
        "http://insecure.com",
        PermissionType::CAMERA,
        true,
        [&](PermissionStatus status) {
            EXPECT_EQ(status, PermissionStatus::DENIED);
            callback_called = true;
        });
    
    EXPECT_TRUE(callback_called);
}

} // namespace
} // namespace browser
11.2 Integration Tests
C++

// File: tests/media_device_integration_test.cpp

#include <gtest/gtest.h>
#include "browser/media/media_device_manager.h"
#include "browser/permissions/permission_manager.h"

namespace browser {
namespace {

class MediaDeviceIntegrationTest : public ::testing::Test {
protected:
    void SetUp() override {
        permission_manager_ = std::make_unique<PermissionManager>();
        ASSERT_TRUE(permission_manager_->Initialize());
        
        device_manager_ = std::make_unique<MediaDeviceManager>();
        ASSERT_TRUE(device_manager_->Initialize());
    }
    
    std::unique_ptr<PermissionManager> permission_manager_;
    std::unique_ptr<MediaDeviceManager> device_manager_;
};

TEST_F(MediaDeviceIntegrationTest, EnumerateDevicesWithoutPermission) {
    bool callback_called = false;
    
    device_manager_->EnumerateDevices(
        false, // no permissions
        [&](const std::vector<MediaDeviceInfo>& devices) {
            // Without permissions, labels should be empty
            for (const auto& device : devices) {
                EXPECT_TRUE(device.label.empty() || 
                           device.label == "");
            }
            callback_called = true;
        });
    
    EXPECT_TRUE(callback_called);
}

TEST_F(MediaDeviceIntegrationTest, EnumerateDevicesWithPermission) {
    permission_manager_->SetPermission(
        "https://example.com",
        PermissionType::CAMERA,
        PermissionStatus::GRANTED);
    
    bool callback_called = false;
    
    device_manager_->EnumerateDevices(
        true, // has permissions
        [&](const std::vector<MediaDeviceInfo>& devices) {
            // With permissions, labels should be present
            bool found_camera = false;
            for (const auto& device : devices) {
                if (device.kind == MediaDeviceKind::VIDEO_INPUT) {
                    EXPECT_FALSE(device.label.empty());
                    found_camera = true;
                }
            }
            callback_called = true;
        });
    
    EXPECT_TRUE(callback_called);
}

} // namespace
} // namespace browser
11.3 JavaScript API Tests
HTML

<!-- File: tests/media_api_test.html -->

<!DOCTYPE html>
<html>
<head>
    <title>Media API Tests</title>
</head>
<body>
    <h1>Media API Tests</h1>
    <div id="results"></div>
    
    <script>
        const results = document.getElementById('results');
        
        function log(message) {
            const p = document.createElement('p');
            p.textContent = message;
            results.appendChild(p);
        }
        
        async function testEnumerateDevices() {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                log(`✓ enumerateDevices: Found ${devices.length} devices`);
                
                devices.forEach((device, i) => {
                    log(`  Device ${i}: ${device.kind} - ${device.label || 'No permission'}`);
                });
                
                return true;
            } catch (error) {
                log(`✗ enumerateDevices failed: ${error.message}`);
                return false;
            }
        }
        
        async function testGetUserMediaVideo() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true
                });
                
                log(`✓ getUserMedia (video): Stream ID = ${stream.id}`);
                log(`  Video tracks: ${stream.getVideoTracks().length}`);
                
                // Stop tracks
                stream.getTracks().forEach(track => track.stop());
                
                return true;
            } catch (error) {
                log(`✗ getUserMedia (video) failed: ${error.message}`);
                return false;
            }
        }
        
        async function testGetUserMediaAudio() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: true
                });
                
                log(`✓ getUserMedia (audio): Stream ID = ${stream.id}`);
                log(`  Audio tracks: ${stream.getAudioTracks().length}`);
                
                // Stop tracks
                stream.getTracks().forEach(track => track.stop());
                
                return true;
            } catch (error) {
                log(`✗ getUserMedia (audio) failed: ${error.message}`);
                return false;
            }
        }
        
        async function testGetUserMediaBoth() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });
                
                log(`✓ getUserMedia (both): Stream ID = ${stream.id}`);
                log(`  Video tracks: ${stream.getVideoTracks().length}`);
                log(`  Audio tracks: ${stream.getAudioTracks().length}`);
                
                // Stop tracks
                stream.getTracks().forEach(track => track.stop());
                
                return true;
            } catch (error) {
                log(`✗ getUserMedia (both) failed: ${error.message}`);
                return false;
            }
        }
        
        async function testConstraints() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    }
                });
                
                const track = stream.getVideoTracks()[0];
                const settings = track.getSettings();
                
                log(`✓ Constraints: ${settings.width}x${settings.height}`);
                
                stream.getTracks().forEach(track => track.stop());
                
                return true;
            } catch (error) {
                log(`✗ Constraints test failed: ${error.message}`);
                return false;
            }
        }
        
        async function runAllTests() {
            log('Starting tests...\n');
            
            await testEnumerateDevices();
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            await testGetUserMediaVideo();
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            await testGetUserMediaAudio();
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            await testGetUserMediaBoth();
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            await testConstraints();
            
            log('\nTests completed!');
        }
        
        // Run tests on page load
        window.addEventListener('load', runAllTests);
    </script>
</body>
</html>
12. Debugging Guide
12.1 Common Issues and Solutions
Issue 1: Permission Dialog Not Showing
Symptoms:

Website requests camera/mic but nothing happens
No error in console
Debug Steps:

C++

// Add logging in PermissionManager::RequestPermission
LOG(INFO) << "Permission request for: " << PermissionTypeToString(type);
LOG(INFO) << "User gesture: " << user_gesture;
LOG(INFO) << "Origin: " << origin;

// Check if HTTPS requirement is blocking
if (!origin.starts_with("https://")) {
    LOG(WARNING) << "HTTPS required for " << origin;
}
Solutions:

Verify permission manager is initialized
Check IPC messages are being sent/received
Ensure user gesture detection is working
Verify HTTPS (or localhost exception)
Issue 2: Devices Not Enumerating
Symptoms:

enumerateDevices() returns empty array
Devices exist but not detected
Debug Steps:

C++

// Platform-specific debugging

// Windows:
LOG(INFO) << "Media Foundation initialized: " << g_mf_initialized;
LOG(INFO) << "Device count: " << device_count_;

// Linux:
LOG(INFO) << "Checking /dev/video* devices";
system("ls -l /dev/video*");

// macOS:
LOG(INFO) << "AVCaptureDevice count: " << [AVCaptureDevice devices].count;
Solutions:

Initialize platform media libraries
Check OS permissions for camera/mic access
Verify drivers are installed
Test with native OS tools first
Issue 3: IPC Messages Not Received
Symptoms:

Request sent but no response
Promise never resolves
Debug Steps:

C++

// In message handler
LOG(INFO) << "Received IPC: " << message.type;
LOG(INFO) << "Origin: " << message.origin;

// Check callback execution
LOG(INFO) << "Executing callback";
callback(result);
LOG(INFO) << "Callback executed";
Solutions:

Verify IPC channel is established
Check message serialization/deserialization
Ensure callbacks are being called
Test with simple echo message
Issue 4: Stream Opens But No Video
Symptoms:

Permission granted
Stream created
Black video or frozen frame
Debug Steps:

C++

// Check capture status
LOG(INFO) << "Is capturing: " << is_capturing_;
LOG(INFO) << "Frame size: " << width << "x" << height;

// Verify data flow
LOG(INFO) << "Frame received: " << size << " bytes";
Solutions:

Verify device is actually capturing
Check frame format compatibility
Ensure proper buffer management
Test capture in isolation
12.2 Logging Configuration
C++

// File: src/common/logging.h

#ifndef COMMON_LOGGING_H_
#define COMMON_LOGGING_H_

#include <iostream>
#include <sstream>

enum class LogLevel {
    DEBUG,
    INFO,
    WARNING,
    ERROR
};

class Logger {
public:
    Logger(LogLevel level, const char* file, int line);
    ~Logger();
    
    std::ostringstream& stream() { return stream_; }
    
private:
    LogLevel level_;
    std::ostringstream stream_;
};

#define LOG(level) \
    Logger(LogLevel::level, __FILE__, __LINE__).stream()

#define LOG_IF(level, condition) \
    if (condition) LOG(level)

#define DLOG(level) \
    LOG_IF(level, ENABLE_DEBUG_LOGGING)

#endif // COMMON_LOGGING_H_
12.3 Debug Tools
Create a debug page:

HTML

<!-- File: resources/debug/media_debug.html -->

<!DOCTYPE html>
<html>
<head>
    <title>Media Debug Tool</title>
    <style>
        body { font-family: monospace; padding: 20px; }
        .section { margin-bottom: 30px; }
        button { padding: 10px 20px; margin: 5px; }
        video { border: 1px solid #ccc; }
        .log { background: #f0f0f0; padding: 10px; height: 200px; overflow-y: scroll; }
    </style>
</head>
<body>
    <h1>Media Device Debug Tool</h1>
    
    <div class="section">
        <h2>Device Enumeration</h2>
        <button onclick="enumerateDevices()">Enumerate Devices</button>
        <div id="devices"></div>
    </div>
    
    <div class="section">
        <h2>Camera Test</h2>
        <button onclick="startCamera()">Start Camera</button>
        <button onclick="stopCamera()">Stop Camera</button>
        <br><br>
        <video id="camera" width="640" height="480" autoplay></video>
    </div>
    
    <div class="section">
        <h2>Microphone Test</h2>
        <button onclick="startMicrophone()">Start Microphone</button>
        <button onclick="stopMicrophone()">Stop Microphone</button>
        <br><br>
        <canvas id="audioVisualizer" width="640" height="100"></canvas>
    </div>
    
    <div class="section">
        <h2>Log</h2>
        <button onclick="clearLog()">Clear Log</button>
        <div class="log" id="log"></div>
    </div>
    
    <script>
        let cameraStream = null;
        let microphoneStream = null;
        let audioContext = null;
        let analyzer = null;
        
        function log(message) {
            const logDiv = document.getElementById('log');
            const time = new Date().toLocaleTimeString();
            logDiv.innerHTML += `[${time}] ${message}<br>`;
            logDiv.scrollTop = logDiv.scrollHeight;
            console.log(message);
        }
        
        function clearLog() {
            document.getElementById('log').innerHTML = '';
        }
        
        async function enumerateDevices() {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const devicesDiv = document.getElementById('devices');
                
                devicesDiv.innerHTML = '<h3>Found Devices:</h3>';
                
                devices.forEach((device, index) => {
                    devicesDiv.innerHTML += `
                        <div>
                            <strong>${index + 1}.</strong>
                            Kind: ${device.kind}<br>
                            Label: ${device.label || 'No permission'}<br>
                            ID: ${device.deviceId}<br>
                            Group: ${device.groupId}<br>
                        </div>
                        <hr>
                    `;
                });
                
                log(`Enumerated ${devices.length} devices`);
            } catch (error) {
                log(`Error enumerating devices: ${error.message}`);
            }
        }
        
        async function startCamera() {
            try {
                cameraStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    }
                });
                
                const video = document.getElementById('camera');
                video.srcObject = cameraStream;
                
                const track = cameraStream.getVideoTracks()[0];
                const settings = track.getSettings();
                
                log(`Camera started: ${settings.width}x${settings.height} @ ${settings.frameRate}fps`);
            } catch (error) {
                log(`Error starting camera: ${error.message}`);
            }
        }
        
        function stopCamera() {
            if (cameraStream) {
                cameraStream.getTracks().forEach(track => track.stop());
                document.getElementById('camera').srcObject = null;
                cameraStream = null;
                log('Camera stopped');
            }
        }
        
        async function startMicrophone() {
            try {
                microphoneStream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true
                    }
                });
                
                audioContext = new AudioContext();
                analyzer = audioContext.createAnalyser();
                const source = audioContext.createMediaStreamSource(microphoneStream);
                source.connect(analyzer);
                
                analyzer.fftSize = 2048;
                
                visualizeAudio();
                
                const track = microphoneStream.getAudioTracks()[0];
                const settings = track.getSettings();
                
                log(`Microphone started: ${settings.sampleRate}Hz, ${settings.channelCount} channel(s)`);
            } catch (error) {
                log(`Error starting microphone: ${error.message}`);
            }
        }
        
        function stopMicrophone() {
            if (microphoneStream) {
                microphoneStream.getTracks().forEach(track => track.stop());
                if (audioContext) {
                    audioContext.close();
                }
                microphoneStream = null;
                audioContext = null;
                analyzer = null;
                log('Microphone stopped');
            }
        }
        
        function visualizeAudio() {
            if (!analyzer) return;
            
            const canvas = document.getElementById('audioVisualizer');
            const ctx = canvas.getContext('2d');
            const bufferLength = analyzer.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            
            function draw() {
                if (!analyzer) return;
                
                requestAnimationFrame(draw);
                
                analyzer.getByteTimeDomainData(dataArray);
                
                ctx.fillStyle = 'rgb(240, 240, 240)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                
                ctx.lineWidth = 2;
                ctx.strokeStyle = 'rgb(0, 0, 0)';
                ctx.beginPath();
                
                const sliceWidth = canvas.width / bufferLength;
                let x = 0;
                
                for (let i = 0; i < bufferLength; i++) {
                    const v = dataArray[i] / 128.0;
                    const y = v * canvas.height / 2;
                    
                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                    
                    x += sliceWidth;
                }
                
                ctx.lineTo(canvas.width, canvas.height / 2);
                ctx.stroke();
            }
            
            draw();
        }
        
        // Auto-enumerate on load
        window.addEventListener('load', () => {
            log('Page loaded, ready for testing');
            enumerateDevices();
        });
    </script>
</body>
</html>
13. Build Configuration
13.1 CMakeLists.txt
cmake

# File: CMakeLists.txt (additions)

# Media capture support
option(ENABLE_MEDIA_CAPTURE "Enable camera and microphone support" ON)

if(ENABLE_MEDIA_CAPTURE)
    add_definitions(-DENABLE_MEDIA_CAPTURE=1)
    
    # Platform-specific media libraries
    if(WIN32)
        # Windows: Media Foundation
        set(MEDIA_LIBS
            mfplat.lib
            mf.lib
            mfreadwrite.lib
            mfuuid.lib
        )
    elseif(APPLE)
        # macOS: AVFoundation
        find_library(AVFOUNDATION_LIBRARY AVFoundation)
        find_library(COREMEDIA_LIBRARY CoreMedia)
        find_library(COREVIDEO_LIBRARY CoreVideo)
        find_library(COREAUDIO_LIBRARY CoreAudio)
        
        set(MEDIA_LIBS
            ${AVFOUNDATION_LIBRARY}
            ${COREMEDIA_LIBRARY}
            ${COREVIDEO_LIBRARY}
            ${COREAUDIO_LIBRARY}
        )
    elseif(UNIX)
        # Linux: V4L2 and ALSA
        find_package(PkgConfig REQUIRED)
        pkg_check_modules(V4L2 REQUIRED libv4l2)
        pkg_check_modules(ALSA REQUIRED alsa)
        
        set(MEDIA_LIBS
            ${V4L2_LIBRARIES}
            ${ALSA_LIBRARIES}
        )
        
        include_directories(
            ${V4L2_INCLUDE_DIRS}
            ${ALSA_INCLUDE_DIRS}
        )
    endif()
    
    # Media source files
    set(MEDIA_SOURCES
        src/browser/media/media_device_manager.cpp
        src/browser/media/device_enumerator.cpp
        src/browser/media/media_stream_manager.cpp
        src/browser/permissions/permission_manager.cpp
        src/browser/permissions/permission_database.cpp
        src/browser/ui/permission_dialog.cpp
        src/renderer/media/navigator_media_devices.cpp
    )
    
    # Platform-specific sources
    if(WIN32)
        list(APPEND MEDIA_SOURCES
            src/browser/media/platform/windows/camera_capture_win.cpp
            src/browser/media/platform/windows/audio_capture_win.cpp
        )
    elseif(APPLE)
        list(APPEND MEDIA_SOURCES
            src/browser/media/platform/mac/camera_capture_mac.mm
            src/browser/media/platform/mac/audio_capture_mac.mm
        )
    elseif(UNIX)
        list(APPEND MEDIA_SOURCES
            src/browser/media/platform/linux/camera_capture_linux.cpp
            src/browser/media/platform/linux/audio_capture_linux.cpp
        )
    endif()
    
    add_library(media_capture ${MEDIA_SOURCES})
    target_link_libraries(media_capture ${MEDIA_LIBS} sqlite3)
endif()

# Link media library to browser
target_link_libraries(browser media_capture)
13.2 Package Dependencies
Debian/Ubuntu:
Bash

# File: scripts/install_dependencies.sh

#!/bin/bash

# Media capture dependencies
sudo apt-get install -y \
    libv4l-dev \
    libasound2-dev \
    libpulse-dev \
    libsqlite3-dev

# Optional: For better codec support
sudo apt-get install -y \
    libavcodec-dev \
    libavformat-dev \
    libavutil-dev
macOS:
Bash

# File: scripts/install_dependencies_mac.sh

#!/bin/bash

# Install via Homebrew
brew install sqlite3

# macOS frameworks are included by default
Windows:
PowerShell

# File: scripts/install_dependencies.ps1

# Download Media Foundation SDK (included in Windows SDK)
# Install via Visual Studio Installer:
# - Windows SDK
# - C++ Desktop Development Tools
14. Deployment Checklist
Pre-Deployment
 All unit tests passing
 All integration tests passing
 Manual testing on all platforms (Windows, macOS, Linux)
 Permission dialog displays correctly
 Camera/microphone enumeration works
 getUserMedia() returns streams
 Permissions persist correctly
 HTTPS enforcement working
 User gesture requirement working
 Device indicators show when active
 Memory leaks checked
 Performance profiling completed
 Security review completed
Platform-Specific Checks
Windows
 Media Foundation initialized correctly
 Devices enumerate properly
 Capture works with different cameras
 Audio devices work (input/output)
 App manifest includes camera/microphone capabilities
macOS
 AVFoundation permissions requested
 Info.plist includes usage descriptions:
XML

<key>NSCameraUsageDescription</key>
<string>This app needs camera access for video calls</string>
<key>NSMicrophoneUsageDescription</key>
<string>This app needs microphone access for audio calls</string>
 Code signing includes camera entitlement
Linux
 V4L2 devices detected
 ALSA/PulseAudio configured
 AppArmor/SELinux policies allow device access
 Desktop file includes permissions
Documentation
 API documentation updated
 User guide includes permission instructions
 Developer documentation includes integration guide
 Known issues documented
 Changelog updated
Release Notes Template
Markdown

## Version X.Y.Z - Media Capture Support

### New Features
- ✨ Camera and microphone access via getUserMedia()
- ✨ Device enumeration with enumerateDevices()
- ✨ Permission management system
- ✨ Visual indicators for active media

### Improvements
- 🔒 HTTPS-only enforcement for media access
- 🔒 User gesture requirement for permission dialogs
- 💾 Persistent permission storage
- 🎨 Platform-native permission dialogs

### Supported Platforms
- ✅ Windows 10/11 (Media Foundation)
- ✅ macOS 10.15+ (AVFoundation)
- ✅ Linux (V4L2/ALSA)

### Known Limitations
- Screen capture not yet implemented
- Advanced constraints partially supported
- Mobile platforms not yet supported

### Breaking Changes
- None

### Migration Guide
No migration required for existing users.

### Testing
- 150+ unit tests
- 50+ integration tests
- Manual testing on all platforms

### Security
- HTTPS requirement enforced
- User gesture detection
- Permission expiry after 90 days
- Secure origin validation
15. Final Integration Steps
Step-by-Step Integration
Initialize Core Components

C++

// In your browser initialization
permission_manager_ = std::make_unique<PermissionManager>();
permission_manager_->Initialize();

media_device_manager_ = std::make_unique<MediaDeviceManager>();
media_device_manager_->Initialize();
Register IPC Handlers

C++

ipc_handler_->RegisterHandler(
    "REQUEST_MEDIA_DEVICES",
    std::bind(&BrowserMain::HandleMediaDeviceRequest, this, _1));

ipc_handler_->RegisterHandler(
    "ENUMERATE_DEVICES",
    std::bind(&BrowserMain::HandleEnumerateDevices, this, _1));
Install JavaScript Bindings

C++

// In renderer process initialization
v8::Local<v8::Object> navigator = GetNavigatorObject();
NavigatorMediaDevices::Install(navigator);
Test Basic Flow

JavaScript

// Test in your browser's console
navigator.mediaDevices.getUserMedia({video: true})
    .then(stream => console.log('Success!', stream))
    .catch(error => console.error('Error:', error));
Conclusion
This comprehensive guide provides everything needed to implement camera and microphone detection and permission handling in your browser. Follow the implementation steps in order, test thoroughly on each platform, and refer to the debugging section for any issues.

Quick Start Priority:
✅ Implement PermissionManager and PermissionDatabase
✅ Create MediaDeviceManager and platform-specific capture
✅ Set up IPC communication layer
✅ Implement JavaScript bindings for navigator.mediaDevices
✅ Create and test permission dialog UI
✅ Add visual indicators for active media
✅ Write and run tests
✅ Deploy and monitor
Support Resources:
WebRTC specification: https://w3c.github.io/mediacapture-main/
Permissions API: https://w3c.github.io/permissions/
Platform APIs documentation (Windows/macOS/Linux)
Good luck with your implementation! 🚀

