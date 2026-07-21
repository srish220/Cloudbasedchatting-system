import React, { useState } from "react";
import {
  Comment,
  Image,
  Button,
  Confirm,
  Icon,
  Modal,
  Form,
} from "semantic-ui-react";
import TimeAgo from "javascript-time-ago";
import en from "javascript-time-ago/locale/en";

import firebase from "../../../server/firebase";
import "./MessageContent.css";

TimeAgo.locale(en);

const timeAgo = new TimeAgo();

const MessageContent = (props) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editedText, setEditedText] = useState(
    props.message?.content || ""
  );
  const [deleting, setDeleting] = useState(false);
  const [updating, setUpdating] = useState(false);

  const messageUser = props.message?.user || {};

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

  const openEditModal = () => {
    setEditedText(props.message?.content || "");
    setEditOpen(true);
  };

  const updateMessage = async () => {
    const trimmedText = editedText.trim();

    if (!props.ownMessage) {
      return;
    }

    if (!props.channelId || !props.message?.id) {
      alert("Missing channel or message information.");
      return;
    }

    if (!trimmedText) {
      alert("Message cannot be empty.");
      return;
    }

    try {
      setUpdating(true);

      await firebase
        .database()
        .ref("messages")
        .child(props.channelId)
        .child(props.message.id)
        .update({
          content: trimmedText,
          edited: true,
          editedAt: firebase.database.ServerValue.TIMESTAMP,
        });

      setEditOpen(false);
    } catch (error) {
      console.error("Failed to edit message:", error);
      alert("Could not edit the message.");
    } finally {
      setUpdating(false);
    }
  };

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

            {props.message?.edited && (
              <span style={{ marginLeft: "8px" }}>
                edited
              </span>
            )}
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
            <div style={{ marginTop: "8px" }}>
              {!props.message?.image && (
                <Button
                  basic
                  size="mini"
                  color="blue"
                  disabled={deleting || updating}
                  onClick={openEditModal}
                >
                  <Icon name="edit" />
                  Edit
                </Button>
              )}

              <Button
                basic
                size="mini"
                color="red"
                loading={deleting}
                disabled={deleting || updating}
                onClick={() => setConfirmOpen(true)}
              >
                <Icon name="trash" />
                Delete
              </Button>
            </div>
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

      <Modal
        size="tiny"
        open={editOpen}
        onClose={() => {
          if (!updating) {
            setEditOpen(false);
          }
        }}
      >
        <Modal.Header>Edit message</Modal.Header>

        <Modal.Content>
          <Form>
            <Form.TextArea
              value={editedText}
              onChange={(event) =>
                setEditedText(event.target.value)
              }
              placeholder="Edit your message"
            />
          </Form>
        </Modal.Content>

        <Modal.Actions>
          <Button
            disabled={updating}
            onClick={() => setEditOpen(false)}
          >
            Cancel
          </Button>

          <Button
            primary
            loading={updating}
            disabled={updating || !editedText.trim()}
            onClick={updateMessage}
          >
            Save changes
          </Button>
        </Modal.Actions>
      </Modal>
    </>
  );
};

export default MessageContent;