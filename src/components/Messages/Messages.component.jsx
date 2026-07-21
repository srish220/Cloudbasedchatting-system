import React, { useEffect, useState, useRef } from "react";

import MessageHeader from "./MessageHeader/MessageHeader.component";
import MessageContent from "./MessageContent/MessageContent.component";
import MessageInput from "./MessageInput/MessageInput.component";
import { connect } from "react-redux";
import {
  setfavouriteChannel,
  removefavouriteChannel,
} from "../../store/actioncreator";
import firebase from "../../server/firebase";
import { Segment, Comment } from "semantic-ui-react";
import "./Messages.css";
import background_img from "./image.webp";

const Messages = (props) => {
  const messageRef = firebase.database().ref("messages");
  const usersRef = firebase.database().ref("users");

  const [messagesState, setMessagesState] = useState([]);
  const [searchTermState, setSearchTermState] = useState("");

  const divRef = useRef(null);

  useEffect(() => {
    if (!props.channel?.id) {
      setMessagesState([]);
      return undefined;
    }

    const channelMessagesRef = messageRef.child(props.channel.id);

    setMessagesState([]);

    const handleMessageAdded = (snap) => {
      const newMessage = {
        id: snap.key,
        ...snap.val(),
      };

      setMessagesState((currentState) => {
        const alreadyExists = currentState.some(
          (message) => message.id === newMessage.id
        );

        if (alreadyExists) {
          return currentState;
        }

        return [...currentState, newMessage];
      });
    };

    const handleMessageChanged = (snap) => {
      const changedMessage = {
        id: snap.key,
        ...snap.val(),
      };

      setMessagesState((currentState) =>
        currentState.map((message) =>
          message.id === changedMessage.id ? changedMessage : message
        )
      );
    };

    const handleMessageRemoved = (snap) => {
      setMessagesState((currentState) =>
        currentState.filter((message) => message.id !== snap.key)
      );
    };

    channelMessagesRef.on("child_added", handleMessageAdded);
    channelMessagesRef.on("child_changed", handleMessageChanged);
    channelMessagesRef.on("child_removed", handleMessageRemoved);

    return () => {
      channelMessagesRef.off("child_added", handleMessageAdded);
      channelMessagesRef.off("child_changed", handleMessageChanged);
      channelMessagesRef.off("child_removed", handleMessageRemoved);
    };
  }, [props.channel]);

  useEffect(() => {
    if (!props.user?.uid) {
      return undefined;
    }

    const favouriteRef = usersRef
      .child(props.user.uid)
      .child("favourite");

    const handleFavouriteAdded = (snap) => {
      props.setfavouriteChannel(snap.val());
    };

    const handleFavouriteRemoved = (snap) => {
      props.removefavouriteChannel(snap.val());
    };

    favouriteRef.on("child_added", handleFavouriteAdded);
    favouriteRef.on("child_removed", handleFavouriteRemoved);

    return () => {
      favouriteRef.off("child_added", handleFavouriteAdded);
      favouriteRef.off("child_removed", handleFavouriteRemoved);
    };
  }, [props.user]);

  useEffect(() => {
    if (divRef.current) {
      divRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [messagesState]);

  const imageLoaded = () => {
    if (divRef.current) {
      divRef.current.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  };

  const filterMessageBySearchTerm = () => {
    const escapedSearchTerm = searchTermState.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const regex = new RegExp(escapedSearchTerm, "i");

    return messagesState.filter((message) => {
      const content = message.content || "";
      const username = message.user?.name || "";

      return regex.test(content) || regex.test(username);
    });
  };

  const displayMessages = () => {
    const messagesToDisplay = searchTermState.trim()
      ? filterMessageBySearchTerm()
      : messagesState;

    return messagesToDisplay.map((message) => {
      const ownMessage =
        message.user?.id === props.user?.uid;

      return (
        <MessageContent
          key={message.id}
          message={message}
          ownMessage={ownMessage}
          channelId={props.channel?.id}
          currentUserId={props.user?.uid}
          imageLoaded={imageLoaded}
        />
      );
    });
  };

  const uniqueUsersCount = () => {
    const uniqueUsers = new Set();

    messagesState.forEach((message) => {
      if (message.user?.id) {
        uniqueUsers.add(message.user.id);
      }
    });

    return uniqueUsers.size;
  };

  const searchTermChange = (event) => {
    setSearchTermState(event.target.value);
  };

  const isStarred = () => {
    const favouriteChannels = props.favouriteChannels || {};

    return Boolean(
      props.channel?.id &&
        Object.keys(favouriteChannels).includes(props.channel.id)
    );
  };

  const starChange = async () => {
    if (!props.user?.uid || !props.channel?.id) {
      return;
    }

    const favouriteRef = usersRef
      .child(props.user.uid)
      .child("favourite")
      .child(props.channel.id);

    try {
      if (isStarred()) {
        await favouriteRef.remove();
      } else {
        await favouriteRef.set({
          channelId: props.channel.id,
          channelName: props.channel.name,
        });
      }
    } catch (error) {
      console.error("Failed to update favourite channel:", error);
    }
  };

  return (
    <div className="messages">
      <MessageHeader
        starChange={starChange}
        starred={isStarred()}
        isPrivateChat={props.channel?.isPrivateChat}
        searchTermChange={searchTermChange}
        channelName={props.channel?.name}
        uniqueUsers={uniqueUsersCount()}
      />

      <Segment
        id="msgs"
        className="messagecontent"
        style={{
          backgroundImage: `url(${background_img})`,
        }}
      >
        <Comment.Group>
          {displayMessages()}
          <div ref={divRef} />
        </Comment.Group>
      </Segment>

      <MessageInput />
    </div>
  );
};

const mapStateToProps = (state) => {
  return {
    channel: state.channel.currentChannel,
    user: state.user.currentUser,
    favouriteChannels:
      state.favouriteChannel.favouriteChannel || {},
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    setfavouriteChannel: (channel) =>
      dispatch(setfavouriteChannel(channel)),
    removefavouriteChannel: (channel) =>
      dispatch(removefavouriteChannel(channel)),
  };
};

export default connect(
  mapStateToProps,
  mapDispatchToProps
)(Messages);