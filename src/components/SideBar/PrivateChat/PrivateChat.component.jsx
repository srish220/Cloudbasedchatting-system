import React, { useState, useEffect } from "react";
import { connect } from "react-redux";
import { Menu, Icon } from "semantic-ui-react";

import firebase from "../../../server/firebase";
import { setChannel } from "../../../store/actioncreator";
import { Notification } from "../Notification/Notification.component";

const PrivateChat = (props) => {
  const [usersState, setUsersState] = useState([]);
  const [connectedUsersState, setConnectedUsersState] = useState([]);

  const usersRef = firebase.database().ref("users");
  const connectedRef = firebase.database().ref(".info/connected");
  const statusRef = firebase.database().ref("status");

  useEffect(() => {
    const handleUserAdded = (snap) => {
      const userData = snap.val() || {};

      const user = {
        ...userData,
        id: snap.key,
        name:
          userData.displayName ||
          userData.name ||
          userData.email ||
          "Unknown user",
        isPrivateChat: true,
      };

      setUsersState((currentUsers) => {
        const alreadyExists = currentUsers.some(
          (existingUser) => existingUser.id === user.id
        );

        if (alreadyExists) {
          return currentUsers.map((existingUser) =>
            existingUser.id === user.id ? user : existingUser
          );
        }

        return [...currentUsers, user];
      });
    };

    const handleUserChanged = (snap) => {
      const userData = snap.val() || {};

      const changedUser = {
        ...userData,
        id: snap.key,
        name:
          userData.displayName ||
          userData.name ||
          userData.email ||
          "Unknown user",
        isPrivateChat: true,
      };

      setUsersState((currentUsers) =>
        currentUsers.map((user) =>
          user.id === changedUser.id ? changedUser : user
        )
      );
    };

    const handleUserRemoved = (snap) => {
      setUsersState((currentUsers) =>
        currentUsers.filter((user) => user.id !== snap.key)
      );
    };

    usersRef.on("child_added", handleUserAdded);
    usersRef.on("child_changed", handleUserChanged);
    usersRef.on("child_removed", handleUserRemoved);

    return () => {
      usersRef.off("child_added", handleUserAdded);
      usersRef.off("child_changed", handleUserChanged);
      usersRef.off("child_removed", handleUserRemoved);
    };
  }, []);

  useEffect(() => {
    if (!props.user?.uid) {
      return undefined;
    }

    const handleConnectionChange = (snap) => {
      if (!snap.val()) {
        return;
      }

      const currentUserStatusRef = statusRef.child(props.user.uid);

      currentUserStatusRef
        .onDisconnect()
        .remove()
        .then(() => currentUserStatusRef.set(true))
        .catch((error) => {
          console.error("Could not update online status:", error);
        });
    };

    connectedRef.on("value", handleConnectionChange);

    return () => {
      connectedRef.off("value", handleConnectionChange);
    };
  }, [props.user]);

  useEffect(() => {
    const handleStatusAdded = (snap) => {
      setConnectedUsersState((currentUsers) => {
        if (currentUsers.includes(snap.key)) {
          return currentUsers;
        }

        return [...currentUsers, snap.key];
      });
    };

    const handleStatusRemoved = (snap) => {
      setConnectedUsersState((currentUsers) =>
        currentUsers.filter((userId) => userId !== snap.key)
      );
    };

    statusRef.on("child_added", handleStatusAdded);
    statusRef.on("child_removed", handleStatusRemoved);

    return () => {
      statusRef.off("child_added", handleStatusAdded);
      statusRef.off("child_removed", handleStatusRemoved);
    };
  }, []);

  const generateChannelId = (otherUserId) => {
    if (!props.user?.uid || !otherUserId) {
      return "";
    }

    return [props.user.uid, otherUserId].sort().join("_");
  };

  const setLastVisited = (user, channel) => {
    if (!user?.uid || !channel?.id) {
      return;
    }

    const lastVisitedRef = usersRef
      .child(user.uid)
      .child("lastVisited")
      .child(channel.id);

    lastVisitedRef.set(firebase.database.ServerValue.TIMESTAMP);

    lastVisitedRef
      .onDisconnect()
      .set(firebase.database.ServerValue.TIMESTAMP);
  };

  const selectUser = (selectedUser) => {
    if (!props.user?.uid || !selectedUser?.id) {
      return;
    }

    const privateChannel = {
      ...selectedUser,
      originalUserId: selectedUser.id,
      id: generateChannelId(selectedUser.id),
      isPrivateChat: true,
    };

    // Save the channel being left, only when one is already selected.
    if (props.channel?.id) {
      setLastVisited(props.user, props.channel);
    }

    setLastVisited(props.user, privateChannel);
    props.selectChannel(privateChannel);
  };

  const displayUsers = () => {
    if (!props.user?.uid) {
      return null;
    }

    return usersState
      .filter((user) => user.id !== props.user.uid)
      .map((user) => {
        const privateChannelId = generateChannelId(user.id);
        const isOnline = connectedUsersState.includes(user.id);

        return (
          <Menu.Item
            key={user.id}
            name={user.name}
            onClick={() => selectUser(user)}
            active={props.channel?.id === privateChannelId}
          >
            <Icon
              name="circle"
              color={isOnline ? "green" : "grey"}
            />

            <Notification
              user={props.user}
              channel={props.channel}
              notificationChannelId={privateChannelId}
              displayName={`@ ${user.name}`}
            />
          </Menu.Item>
        );
      });
  };

  const otherUsersCount = props.user?.uid
    ? usersState.filter((user) => user.id !== props.user.uid).length
    : 0;

  return (
    <Menu.Menu style={{ marginTop: "35px" }}>
      <Menu.Item style={{ fontSize: "17px" }}>
        <span>
          <Icon name="mail" /> Chat
        </span>
        ({otherUsersCount})
      </Menu.Item>

      {displayUsers()}
    </Menu.Menu>
  );
};

const mapStateToProps = (state) => {
  return {
    user: state.user.currentUser,
    channel: state.channel.currentChannel,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    selectChannel: (channel) => dispatch(setChannel(channel)),
  };
};

export default connect(
  mapStateToProps,
  mapDispatchToProps
)(PrivateChat);