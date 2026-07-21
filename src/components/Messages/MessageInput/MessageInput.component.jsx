import React, { useState } from "react";
import { Segment, Input, Button } from "semantic-ui-react";
import EmojiPicker from "emoji-picker-react";

import firebase from "../../../server/firebase";
import { connect } from "react-redux";
import { ImageUpload } from "../ImageUpload/ImageUpload.component";

const CLOUDINARY_CLOUD_NAME = "azlet5ou";
const CLOUDINARY_UPLOAD_PRESET = "cloudchat_upload";

const MessageInput = (props) => {
  const messageRef = firebase.database().ref("messages");

  const [messageState, setMessageState] = useState("");
  const [fileDialogState, setFileDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  const createMessageInfo = (imageUrl = "") => {
    return {
      user: {
        avatar: props.user?.photoURL || "",
        name: props.user?.displayName || "Unknown user",
        id: props.user?.uid,
      },
      content: messageState.trim(),
      image: imageUrl,
      timestamp: firebase.database.ServerValue.TIMESTAMP,
    };
  };

  const sendMessage = async (imageUrl = "") => {
    if (!props.channel?.id || !props.user?.uid) {
      alert("Please select a channel first.");
      return;
    }

    if (!messageState.trim() && !imageUrl) {
      return;
    }

    try {
      await messageRef
        .child(props.channel.id)
        .push()
        .set(createMessageInfo(imageUrl));

      setMessageState("");
      setFileDialog(false);
      setEmojiPickerOpen(false);
    } catch (error) {
      console.error("Message sending failed:", error);
      alert("Could not send the message.");
    }
  };

  const onMessageChange = (event) => {
    setMessageState(event.target.value);
  };

  const onEmojiClick = (event, emojiObject) => {
    if (!emojiObject?.emoji) {
      return;
    }

    setMessageState((currentMessage) => {
      return `${currentMessage}${emojiObject.emoji}`;
    });
  };

  const uploadToCloudinary = async (file) => {
    if (!file) {
      throw new Error("No image selected.");
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error("Only JPG, PNG, WEBP and GIF images are allowed.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("The image must be smaller than 5 MB.");
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message || "Cloudinary image upload failed."
      );
    }

    return data.secure_url;
  };

  const uploadImage = async (file) => {
    try {
      setUploading(true);

      const imageUrl = await uploadToCloudinary(file);

      await sendMessage(imageUrl);
    } catch (error) {
      console.error("Image upload failed:", error);
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  const createActionButtons = () => {
    return (
      <>
        <Button
          icon="smile outline"
          disabled={uploading}
          onClick={() => {
            setEmojiPickerOpen((currentState) => !currentState);
          }}
        />

        <Button
          icon="send"
          disabled={uploading}
          onClick={() => sendMessage()}
        />

        <Button
          icon="upload"
          loading={uploading}
          disabled={uploading}
          onClick={() => setFileDialog(true)}
        />
      </>
    );
  };

  return (
    <Segment style={{ position: "relative" }}>
      {emojiPickerOpen && (
        <div
          style={{
            position: "absolute",
            bottom: "60px",
            right: "10px",
            zIndex: 1000,
          }}
        >
          <EmojiPicker
            onEmojiClick={onEmojiClick}
            disableSearchBar={false}
            disableSkinTonePicker={false}
          />
        </div>
      )}

      <Input
        onChange={onMessageChange}
        fluid
        name="message"
        value={messageState}
        label={createActionButtons()}
        labelPosition="right"
        disabled={uploading}
        placeholder="Type a message..."
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
          }
        }}
      />

      <ImageUpload
        uploadImage={uploadImage}
        open={fileDialogState}
        onClose={() => {
          if (!uploading) {
            setFileDialog(false);
          }
        }}
      />
    </Segment>
  );
};

const mapStateToProps = (state) => {
  return {
    user: state.user.currentUser,
    channel: state.channel.currentChannel,
  };
};

export default connect(mapStateToProps)(MessageInput);