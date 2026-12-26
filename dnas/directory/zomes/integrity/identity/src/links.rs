//! Who may write each kind of link, sent on to the rules of what it is about.

use hdi::prelude::*;

use crate::{
    board, bot_review, feedback, feedback_comment, follow, founders, invalid, takedown, LinkTypes,
};

/// Links that describe an agent must be written by that agent.
pub fn validate_create_link(
    link_type: LinkTypes,
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    match link_type {
        LinkTypes::AgentToProfile
        | LinkTypes::AgentToGrants
        | LinkTypes::AgentToListings
        | LinkTypes::AgentToCover
        | LinkTypes::AgentToComments => {
            let base = action.base_address.clone().into_agent_pub_key();
            if base == Some(migrate_proof::link_origin(action)?.author) {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid(
                    "agents can only link their own profile, grants, listings, cover and comments",
                )
            }
        }
        LinkTypes::Follows
        | LinkTypes::Followers
        | LinkTypes::FollowAccepts
        | LinkTypes::FollowRejects
        | LinkTypes::RequiresFollowApproval => follow::validate_create_link(link_type, action),
        LinkTypes::AllFeedback => feedback::validate_listing_link(action),
        LinkTypes::FeedbackVotes => feedback::validate_vote_link(action),
        LinkTypes::FeedbackComments => feedback_comment::validate_comment_link(action),
        LinkTypes::FeedbackCommentLikes => feedback_comment::validate_like_link(action),
        LinkTypes::BotMarks | LinkTypes::BotReviewVotes | LinkTypes::ReReviews => {
            bot_review::validate_create_link(link_type, action)
        }
        LinkTypes::BoardCandidacy
        | LinkTypes::BoardVotes
        | LinkTypes::Active
        | LinkTypes::Deactivated => board::validate_create_link(link_type, action),
        LinkTypes::FoundingSeats => founders::validate_seat_link(action),
        LinkTypes::Takedowns => takedown::validate_listing(action),
        LinkTypes::PutBacks => takedown::validate_vote(action),
        LinkTypes::UrgentReports => takedown::validate_urgent(action),
        _ => Ok(ValidateCallbackResult::Valid),
    }
}
