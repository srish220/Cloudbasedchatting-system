import React, { useState, useEffect } from "react";
import { Label } from "semantic-ui-react";

import firebase from "../../../server/firebase";

export const Notification = (props) => {
  const messagesRef = firebase.database().ref("messages");
  const usersRef = firebase.database().ref("users");

  const [channelsVisitedState, setChannelsVisitedState] = useState({});
  const [messagesTimeStampState, setMessagesTimeStampState] = useState({});

  useEffect(() => {
    if (!props.user) {
      return;
    }

    const lastVisitedRef = usersRef
      .child(props.user.uid)
      .child("lastVisited");

    const handleLastVisited = (snap) => {
      setChannelsVisitedState(snap.val() || {});
    };

    const handleMessages = (snap) => {
      const messages = snap.val() || {};
      const messagesTimeStamp = {};

      Object.keys(messages).forEach((channelId) => {
        const channelMessages = messages[channelId] || {};

        messagesTimeStamp[channelId] = Object.keys(channelMessages)
          .map((messageId) => channelMessages[messageId]?.timestamp)
          .filter((timestamp) => timestamp !== undefined);
      });

      setMessagesTimeStampState(messagesTimeStamp);
    };

    lastVisitedRef.on("value", handleLastVisited);
    messagesRef.on("value", handleMessages);

    return () => {
      lastVisitedRef.off("value", handleLastVisited);
      messagesRef.off("value", handleMessages);
    };
  }, [props.user]);

  const calculateNotificationCount = (channelId) => {
    if (
      !channelId ||
      !props.channel ||
      props.channel.id === channelId
    ) {
      return null;
    }

    const lastVisited = channelsVisitedState[channelId];
    const channelMessagesTimeStamp =
      messagesTimeStampState[channelId] || [];

    const notificationCount = channelMessagesTimeStamp.filter(
      (timestamp) => !lastVisited || lastVisited < timestamp
    ).length;

    return notificationCount === 0 ? null : (
      <Label color="red">{notificationCount}</Label>
    );
  };

  return (
    <>
      {props.displayName}
      {calculateNotificationCount(props.notificationChannelId)}
    </>
  );
};