import React, { useState } from "react";
import {
  Comment,
  Image,
  Button,
  Confirm,
  Icon,
} from "semantic-ui-react";
import TimeAgo from "javascript-time-ago";
import en from "javascript-time-ago/locale/en";

import firebase from "../../../server/firebase";
import "./MessageContent.css";

TimeAgo.locale(en);

const timeAgo = new TimeAgo();

const MessageContent = (props) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const deleteMessage = async () => {
    if (!props.ownMessage) {
      return;
    }

    if (!props.channelId || !props.message?.id) {
      console.error("Missing channel ID or message ID.");
      return;
    }

    try {
      setDeleting(true);

      await firebase
        .database()
        .ref("messages")
        .child(props.channelId)
        .child(props.message.id)
        .remove();

      setConfirmOpen(false);
    } catch (error) {
      console.error("Failed to delete message:", error);
      alert("Could not delete the message.");
    } finally {
      setDeleting(false);
    }
  };

  const messageUser = props.message?.user || {};

  return (
    <>
      <Comment
        style={{
          borderRadius: "10px",
          background: "#DAF7A6",
          padding: "10px",
          width: "auto",
          height: "auto",
          position: "relative",
        }}
      >
        <Comment.Avatar
          src={messageUser.avatar || ""}
          alt={messageUser.name || "User"}
        />

        <Comment.Content
          className={props.ownMessage ? "ownMessage" : null}
        >
          <Comment.Author as="span">
            {messageUser.name || "Unknown user"}
          </Comment.Author>

          <Comment.Metadata>
            {props.message?.timestamp
              ? timeAgo.format(props.message.timestamp)
              : ""}
          </Comment.Metadata>

          {props.message?.image ? (
            <Image
              onLoad={props.imageLoaded}
              src={props.message.image}
              alt="Chat upload"
              style={{
                maxWidth: "300px",
                borderRadius: "8px",
              }}
            />
          ) : (
            <Comment.Text>
              {props.message?.content || ""}
            </Comment.Text>
          )}

          {props.ownMessage && (
            <Button
              basic
              size="mini"
              color="red"
              loading={deleting}
              disabled={deleting}
              onClick={() => setConfirmOpen(true)}
              style={{
                marginTop: "8px",
              }}
            >
              <Icon name="trash" />
              Delete
            </Button>
          )}
        </Comment.Content>
      </Comment>

      <Confirm
        open={confirmOpen}
        header="Delete message"
        content="Are you sure you want to delete this message?"
        confirmButton="Delete"
        cancelButton="Cancel"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={deleteMessage}
      />
    </>
  );
};

export default MessageContent;